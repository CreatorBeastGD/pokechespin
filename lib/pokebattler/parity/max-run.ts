/**
 * Compares this site's Max battle simulation with the Pokebattler server. See docs/COMPARISON-max-battles.md.
 *
 *   npm run parity:max                    against the stored answers, no network
 *   npm run parity:max -- live [text]     asks the server now
 *   npm run parity:max -- record [text]   the same, and stores the answers
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { PoGoAPI } from "../../PoGoAPI";
import { readJson, sendPatiently, serverUrl } from "../client";
import { maxFromPage } from "../max-page";
import { maxMovesOf, toMaxFight, type ServerMaxResult } from "../max";
import { checkMoves } from "../moves";
import { maxCases } from "./max-cases";
import { maxPageFromAddress, ownMaxBattles } from "./max-pages";
import { compareMax, type MaxAverages, type MaxDifference } from "./max-steps";
import { firstVisit, type GameData } from "./pages";
import { readAnswer, writeAnswer, type StoredAnswer } from "./store";

const RUNS = Number(process.env.RUNS ?? 20);
const CORPUS = "max-battles";
const DATA = new URL("max-battles-data.json.gz", import.meta.url);

export type MaxOutcome = { name: string; differences: MaxDifference[]; own?: MaxAverages; server?: MaxAverages; problem?: string };

export const readData = (): GameData => JSON.parse(gunzipSync(readFileSync(DATA)).toString("utf8"));

/** Only what the addresses use, and every Max move. */
function used(data: GameData): GameData {
  const names = new Set(maxCases.flatMap((c) => [...new URL(c.address).searchParams.values()]));
  return {
    pokemon: data.pokemon.filter((p) => names.has(p.pokemonId)),
    moves: data.moves.filter((m) => names.has(m.moveId) || /^G?MAX_/.test(m.moveId ?? "")),
    types: data.types,
  };
}

async function ask(request: Record<string, unknown>, moves: string[]): Promise<StoredAnswer> {
  await checkMoves(moves);
  const response = await sendPatiently("fights", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(request) }, new AbortController().signal);
  const answer = await readJson<Record<string, unknown>>(response);
  const keep = ["win", "winRatio", "numSims", "totalCombatTime", "effectiveCombatTime", "deaths", "effectiveDeaths", "lobbyBossHealthRemoved", "combatants", "combatResult"];
  return { recorded: new Date().toISOString().slice(0, 10), host: new URL(serverUrl()).host, request, answer: Object.fromEntries(keep.filter((k) => k in answer).map((k) => [k, answer[k]])) as StoredAnswer["answer"] };
}

export async function compareMaxCorpus(mode: "stored" | "live" | "record", filter = ""): Promise<MaxOutcome[]> {
  firstVisit();
  let data: GameData;
  if (mode === "stored") {
    data = readData();
  } else {
    const [pokemon, moves, types] = await Promise.all([PoGoAPI.getAllPokemonPB(), PoGoAPI.getAllMovesPB(), PoGoAPI.getTypes()]);
    data = used({ pokemon, moves, types });
    if (mode === "record" || !existsSync(DATA)) writeFileSync(DATA, gzipSync(JSON.stringify(data), { level: 9 }));
  }
  const outcomes: MaxOutcome[] = [];
  for (const { name, address } of maxCases.filter((c) => c.name.includes(filter))) {
    try {
      const page = maxPageFromAddress(address, data);
      const input = maxFromPage(page, data);
      const request = toMaxFight(input);
      const stored = mode === "stored" ? readAnswer(CORPUS, name) : await ask(request, maxMovesOf(input));
      if (!stored) throw new Error("no stored answer: record it");
      if (JSON.stringify(stored.request) !== JSON.stringify(request)) throw new Error("the request has changed: record the answer again");
      if (mode === "record") writeAnswer(CORPUS, name, stored);
      outcomes.push({ name, ...compareMax(page, input, await ownMaxBattles(page, data, RUNS), stored.answer as ServerMaxResult, data) });
    } catch (error) {
      outcomes.push({ name, differences: [], problem: String(error instanceof Error ? error.message : error) });
    }
  }
  return outcomes;
}
