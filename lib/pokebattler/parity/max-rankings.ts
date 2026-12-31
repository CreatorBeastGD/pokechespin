/**
 * Compares the Max rankings of one boss: this site's lists and the server's, for every boss of this site.
 *
 *   npm run parity:rankings             against the stored answers, no network
 *   npm run parity:rankings -- record   asks the test server once and stores the answers
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { Calculator } from "../../calculations";
import { PoGoAPI } from "../../PoGoAPI";
import { PokebattlerError, readJson, send, serverUrl } from "../client";
import { askRanking, findMaxBoss, toMaxRanking, toMaxRankingPath, type MaxRankingInput, type RaidsFeed, type RankedPokemon, type ServerRanking } from "../rankings";
import type { GameData } from "./pages";
import { cases, readGameData } from "./store";

const at = (name: string) => new URL(name, import.meta.url);
const read = <T>(name: string): T => JSON.parse(gunzipSync(readFileSync(at(name))).toString("utf8"));
const write = (name: string, value: unknown) => writeFileSync(at(name), gzipSync(JSON.stringify(value), { level: 9 }));

const CORPUS = "max-rankings";
/** CHARGER ("holds the field") is recorded to see which of the server's lists is nearest to "Best Tanks". */
export const RECORDED = ["ESTIMATOR", "TANK", "METER_CHARGE", "CHARGER"];

export type Stored = {
  recorded: string;
  host: string;
  /** The boss as the server plays it; `null`: the server has no ranking of it at this difficulty. */
  boss: { hp: number; cpm: number } | null;
  answers: Record<string, { path: string; answer?: ServerRanking; problem?: string }>;
};
/** `pool`: the Pokémon that the server ranks. */
export type StoredData = GameData & { pool: string[] };

export type MaxCase = { name: string; input: MaxRankingInput };
export const maxCases = (): MaxCase[] =>
  cases(CORPUS).map(({ name, address }) => ({
    name,
    input: { pokemonId: name, raidMode: new URL(address).searchParams.get("raid_mode") ?? "", weather: "EXTREME", level: 40, dynamaxCannon: false, pokebox: false },
  }));

const answerFile = (name: string) => `answers/${CORPUS}/${name}.json.gz`;
export const readStored = (name: string): Stored | null => (existsSync(at(answerFile(name))) ? read<Stored>(answerFile(name)) : null);
export const readMaxData = (): StoredData => read<StoredData>("max-game-data.json.gz");

/** One line of this site's lists. `value` is what the list is sorted by. */
export type OwnRanked = { pokemonId: string; fastMove: string; moveType: string; chargedMove: string | null; value: number; durationMs: number; /** Energy per turn without Max Mushroom. */ plainEpt?: number };
export type OwnLists = { attackers: OwnRanked[]; tanks: OwnRanked[]; chargers: OwnRanked[] };

/** What app/dynamax/rankings/[pokemonId] shows on a first visit without chosen moves ("General"). */
export function ownLists(input: MaxRankingInput, data: GameData): OwnLists {
  // The page's functions change the moves they are given, so each boss starts from fresh data, as a visit does.
  const { pokemon, moves, types } = structuredClone({ pokemon: data.pokemon, moves: data.moves, types: data.types });
  const boss = PoGoAPI.getPokemonPBByID(input.pokemonId, pokemon)[0];
  if (!boss) throw new Error(`Unknown Pokémon ${input.pokemonId}`);
  const all = Calculator.DynamaxPokemon;
  const attackers = PoGoAPI.GetBestAttackersDynamax(boss, pokemon, all, input.raidMode, moves, types, input.weather, false, 1, false, 10000, 4, input.level, []);
  const defenders = PoGoAPI.getGeneralBestDefendersDynamax(boss, pokemon, all, input.raidMode, moves, types, input.weather, 1, 1, 10000, 4, input.level, []);
  const charged = (c: any): string | null => (c.move && (c.ept >= 1 || c.needsMushroom) ? c.move.moveId : null);
  const hits = (d: any) => Calculator.getEffectiveStamina(d.pokemon.stats.baseStamina, 15, input.level) / d.tankScore;
  const ept = (d: any) => d.chargedMove.cycleTotalMEWithMushroom / (d.chargedMove.cycleDuration / 500);
  const defender = (value: (d: any) => number) =>
    defenders
      .map((d) => ({ pokemonId: d.pokemon.pokemonId, fastMove: d.fastMove.moveId, moveType: d.fastMove.type, chargedMove: charged(d.chargedMove), value: value(d), durationMs: d.fastMove.durationMs, plainEpt: d.chargedMove.cycleTotalME / (d.chargedMove.cycleDuration / 500) }))
      .sort((a, b) => b.value - a.value);
  return {
    attackers: attackers.map((a) => ({ pokemonId: a.pokemon.pokemonId, fastMove: a.quickMove.moveId, moveType: a.maxMove.type, chargedMove: charged(a.chargedMove), value: a.damage, durationMs: a.quickMove.durationMs })),
    tanks: defender(hits),
    chargers: defender(ept),
  };
}

/** Only what the comparison reads: each Pokémon with its best moves. */
function trimmed(answer: ServerRanking): ServerRanking {
  const keep = ["attackRating", "tankRating", "meterChargeRate", "shieldRating", "spreadSurvivalFraction", "survivedToEnrage", "firstBodySurvivalMs", "totalCombatTime", "estimator"];
  return {
    sortType: answer.sortType,
    attackers: (answer.attackers ?? []).slice(0, 1).map((boss) => ({
      pokemonId: boss.pokemonId,
      randomMove: {
        defenders: (boss.randomMove?.defenders ?? []).map(({ pokemonId, cp, byMove = [] }) => ({
          pokemonId,
          cp,
          byMove: byMove.slice(-1).map(({ move1, move2, result }) => ({ move1, move2, result: Object.fromEntries(Object.entries(result ?? {}).filter(([k]) => keep.includes(k))) })),
        })),
      },
    })),
  };
}

export async function record(filter = ""): Promise<void> {
  const signal = new AbortController().signal;
  const get = async <T>(path: string): Promise<T> => readJson<T>(await send(path, { headers: { Accept: "application/json" } }, signal));
  const feed = await get<RaidsFeed>("raids");
  if (!filter) {
    const { pokemon } = await get<{ pokemon: any[] }>("pokemon");
    const { move } = await get<{ move: any[] }>("moves");
    const names = new Set([...Calculator.DynamaxPokemon, ...maxCases().map((c) => c.name)]);
    const used = pokemon.filter((p) => names.has(p.pokemonId));
    const usedMoves = new Set(used.flatMap((p) => [...(p.quickMoves ?? []), ...(p.cinematicMoves ?? [])]));
    write("max-game-data.json.gz", {
      pokemon: used,
      moves: move.filter((m) => usedMoves.has(m.moveId) || /^G?MAX_/.test(m.moveId) || m.moveId === "DYNAMAX_CANNON"),
      types: readGameData("raid-one-team").types,
      pool: feed.dynamaxPokemon ?? [],
    } satisfies StoredData);
  }
  mkdirSync(at(`answers/${CORPUS}/`), { recursive: true });
  for (const { name, input } of maxCases().filter((c) => c.name.includes(filter))) {
    const boss = findMaxBoss(feed, input);
    const stored: Stored = { recorded: new Date().toISOString().slice(0, 10), host: new URL(serverUrl()).host, boss, answers: {} };
    for (const sort of boss ? RECORDED : []) {
      const path = toMaxRankingPath(input, sort);
      const started = Date.now();
      try {
        stored.answers[sort] = { path, answer: trimmed(await askRanking(path, signal)) };
      } catch (error) {
        // Not calculated in advance after all: noted and not asked again.
        stored.answers[sort] = { path, problem: error instanceof PokebattlerError ? `${error.kind}: ${error.message}` : String(error) };
      }
      console.log(`${name} ${sort}: ${stored.answers[sort].problem ?? "stored"} (${Date.now() - started} ms)`);
      if (stored.answers[sort].problem) break;
    }
    if (!boss) console.log(`${name}: no ranking on the server`);
    write(answerFile(name), stored);
  }
}

export function serverList(stored: Stored, sort: string): RankedPokemon[] | null {
  const answer = stored.answers[sort]?.answer;
  return answer ? toMaxRanking(answer) : null;
}
