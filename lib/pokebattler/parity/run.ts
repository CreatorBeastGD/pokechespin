/**
 * Compares this site's calculation with the Pokebattler server, step by step, for every address of a
 * corpus. See docs/COMPARISON.md.
 *
 *   npm run parity                    against the stored answers, no network
 *   npm run parity -- live [text]     asks the server now, one question after the other
 *   npm run parity -- record [text]   the same, and stores the answers
 *
 * `text` picks the addresses whose name contains it. The server is NEXT_PUBLIC_POKEBATTLER_API, by
 * default the test server.
 */
import { PoGoAPI } from "../../PoGoAPI";
import { sendPatiently, readJson, serverUrl } from "../client";
import { movesOf, toRaidFight, type ServerResult } from "../mapping";
import { checkMoves } from "../moves";
import { raidFromPage } from "../page";
import { firstVisit, ownBattles, pageFromAddress, type GameData, type Page } from "./pages";
import { compare, ownAverages, ownBattle, serverAverages, serverBattle, type Difference } from "./steps";
import { cases, readAnswer, readGameData, writeAnswer, writeGameData, type Case, type StoredAnswer } from "./store";

export type Outcome = Case & { differences: Difference[]; problem?: string; own?: ReturnType<typeof ownAverages>; server?: ReturnType<typeof serverAverages> };

const RUNS = Number(process.env.RUNS ?? 30);

/** One address on both sides. `answer` is a stored answer or asks the server. */
export async function compareCase(c: Case, data: GameData, answer: (request: unknown, page: Page) => Promise<StoredAnswer | null>): Promise<Outcome> {
  try {
    const page = pageFromAddress(c.address, data);
    const input = raidFromPage(page);
    const request = toRaidFight(input);
    const stored = await answer(request, page);
    if (!stored) return { ...c, differences: [], problem: "no stored answer: record it" };
    if (JSON.stringify(stored.request) !== JSON.stringify(request)) return { ...c, differences: [], problem: "the request has changed: record the answer again" };
    const battles = await ownBattles(page, data.types, RUNS);
    const own = ownAverages(page, battles);
    const server = serverAverages(stored.answer, input.trainers);
    const differences = compare(page, { battle: ownBattle(page, battles[0]), averages: own }, { battle: serverBattle(input, stored.answer), averages: server });
    return { ...c, differences, own, server };
  } catch (error) {
    return { ...c, differences: [], problem: String(error instanceof Error ? error.message : error) };
  }
}

export async function compareStored(corpus: string): Promise<Outcome[]> {
  firstVisit();
  const data = readGameData(corpus);
  const outcomes: Outcome[] = [];
  for (const c of cases(corpus)) outcomes.push(await compareCase(c, data, async () => readAnswer(corpus, c.name)));
  return outcomes;
}

/** Everything the server knows, from the network. */
export async function loadGameData(): Promise<GameData> {
  const [pokemon, moves, types] = await Promise.all([PoGoAPI.getAllPokemonPB(), PoGoAPI.getAllMovesPB(), PoGoAPI.getTypes()]);
  return { pokemon, moves, types };
}

/** Only what the addresses use, so that the stored file stays small. */
export function used(data: GameData, all: Case[]): GameData {
  const names = new Set(all.flatMap((c) => [...new URL(c.address).searchParams.values()]));
  return {
    pokemon: data.pokemon.filter((p) => names.has(p.pokemonId)),
    moves: data.moves.filter((m) => names.has(m.moveId)),
    types: data.types,
  };
}

export async function ask(request: unknown, moves: string[]): Promise<StoredAnswer> {
  await checkMoves(moves);
  const response = await sendPatiently("fights", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(request) }, new AbortController().signal);
  const { combatResult, combatants, ...rest } = await readJson<ServerResult & Record<string, unknown>>(response);
  // The comparison needs these; the rest of the answer is large and says the same in other words.
  const keep = ["win", "winRatio", "numSims", "totalCombatTime", "effectiveCombatTime", "power", "deaths", "effectiveDeaths", "tdo", "enraged"];
  const answer = { ...Object.fromEntries(Object.entries(rest).filter(([key]) => keep.includes(key))), combatants, combatResult } as ServerResult;
  return { recorded: new Date().toISOString().slice(0, 10), host: new URL(serverUrl()).host, request, answer };
}

export async function compareLive(corpus: string, filter: string, store: boolean): Promise<Outcome[]> {
  firstVisit();
  const all = cases(corpus);
  const data = await loadGameData();
  if (store) writeGameData(corpus, used(data, all));
  const outcomes: Outcome[] = [];
  for (const c of all.filter((x) => x.name.includes(filter))) {
    outcomes.push(
      await compareCase(c, data, async (request, page) => {
        const stored = await ask(request, movesOf(raidFromPage(page)));
        if (store) writeAnswer(corpus, c.name, stored);
        return stored;
      }),
    );
  }
  return outcomes;
}
