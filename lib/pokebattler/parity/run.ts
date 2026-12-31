/**
 * Compares this site's calculation with the Pokebattler server, step by step, for every address of a
 * corpus. See docs/COMPARISON.md.
 *
 *   npm run parity                    against the stored answers, no network. Ends with an error when
 *                                     a difference is not in the list of explained ones
 *   npm run parity -- explain         finds the cause of every difference by running the server's rules
 *                                     in a copy of this site's calculation (rules.ts), writes the list
 *   npm run parity -- live [text]     asks the server now, one question after the other
 *   npm run parity -- record [text]   the same, and stores the answers
 *
 * `text` picks the addresses whose name contains it. The server is NEXT_PUBLIC_POKEBATTLER_API, by
 * default the test server.
 */
import { availableParallelism } from "node:os";
import { Worker } from "node:worker_threads";
import { PoGoAPI } from "../../PoGoAPI";
import { sendPatiently, readJson, serverUrl } from "../client";
import { movesOf, toRaidFight, type ServerResult } from "../mapping";
import { checkMoves } from "../moves";
import { raidFromPage } from "../page";
import { firstVisit, ownBattles, pageFromAddress, type GameData, type Page } from "./pages";
import { compare, ownAverages, ownBattle, serverAverages, serverBattle, type Difference } from "./steps";
import { engineWith, pageWith, rulesFor, withSettings, type RuleName } from "./rules";
import { cases, readAnswer, writeAnswer, writeGameData, type Case, type StoredAnswer } from "./store";

export type Outcome = Case & { differences: Difference[]; problem?: string; own?: ReturnType<typeof ownAverages>; server?: ReturnType<typeof serverAverages> };

const RUNS = Number(process.env.RUNS ?? 30);

/** The page behind an address. For one team it sends no second charged move: its calculation has none. */
function pageOf(c: Case, data: GameData): Page {
  const page = pageFromAddress(c.address, data);
  return page.peopleCount === 1 ? { ...page, secondChargedMove: undefined } : page;
}

/** The differences that are left when this site's calculation follows these rules of the server. */
async function play(page: Page, answer: ServerResult, data: GameData, rules: RuleName[]) {
  const changed = pageWith(page, rules);
  const engine = await engineWith(rules);
  const battles = await withSettings(rules, () => ownBattles(changed, data.types, RUNS, engine));
  const own = ownAverages(changed, battles);
  const differences = compare(changed, { battle: ownBattle(changed, battles[0]), averages: own, more: battles.slice(1).map((b) => ownBattle(changed, b)) }, { battle: serverBattle(raidFromPage(changed), answer), averages: serverAverages(answer, page.peopleCount) });
  return { differences, own };
}

export type Proof = Case & {
  /** Each difference and the rules that make it. No rules: not explained. */
  causes: (Difference & { rules: RuleName[] })[];
  /** What is left, or new, when all rules are in. */
  left: Difference[];
  /** Time to win and fainted Pokémon with each single rule. */
  single: Record<string, { timeMs: number; deaths: number }>;
};

const same = (d: Difference) => `${d.step}: ${d.what}`;

/** From this share of the way to the server's number on, a rule is named as a cause. */
const SHARE = 0.15;

/** Finds the rules behind every difference of one address by running them. */
async function proveCase(c: Case, data: GameData, answer: ServerResult): Promise<Proof> {
  const page = pageOf(c, data);
  const rules = rulesFor(page);
  const none = await play(page, answer, data, []);
  const all = await play(page, answer, data, rules);
  const has = (played: { differences: Difference[] }, d: Difference) => played.differences.some((x) => same(x) === same(d));
  const alone = new Map<RuleName, Awaited<ReturnType<typeof play>>>();
  const without = new Map<RuleName, Awaited<ReturnType<typeof play>>>();
  for (const name of rules) {
    alone.set(name, await play(page, answer, data, [name]));
    without.set(name, await play(page, answer, data, rules.filter((r) => r !== name)));
  }
  const NUMBERS: Record<string, "timeMs" | "deaths" | "wins"> = { "time to win": "timeMs", "fainted Pokémon": "deaths", "share of battles won": "wins" };
  const causes = none.differences.map((d) => {
    // Not explained unless it goes away with the rules.
    if (has(all, d)) return { ...d, rules: [] };
    const what = d.step === "result" ? NUMBERS[d.what] : undefined;
    if (what) {
      // Averages: every rule moves them a little. The ones that go the way to the server's number,
      // alone or as the last one of all, are the causes, the largest first.
      const way = all.own[what] - none.own[what];
      const share = (name: RuleName) => (alone.get(name)!.own[what] - none.own[what] + all.own[what] - without.get(name)!.own[what]) / 2 / way;
      const sorted = [...rules].sort((a, b) => share(b) - share(a));
      return { ...d, rules: sorted.filter((name, i) => i === 0 || share(name) >= SHARE) };
    }
    // One rule alone removes it, or it comes back when one is missing.
    const enough = rules.filter((name) => !has(alone.get(name)!, d));
    const needed = rules.filter((name) => has(without.get(name)!, d));
    return { ...d, rules: needed.length ? needed : enough.length ? enough : rules };
  });
  const single = Object.fromEntries([["", none], ["all", all], ...alone].map(([name, played]) => [name, (played as typeof none).own]));
  return { ...c, causes, left: all.differences, single };
}

/** Every stored address, spread over the processors. `task` is run once per address in a worker. */
async function inParallel<T>(task: "compare" | "prove", corpus: string, all: Case[]): Promise<T[]> {
  const count = Math.min(all.length, Math.max(1, availableParallelism() - 2));
  const results: T[] = [];
  // The longest battles first, so that nobody waits for them at the end.
  const order = [...all.keys()].sort((a, b) => Number(all[b].address.includes("supermega")) - Number(all[a].address.includes("supermega")));
  let next = 0;
  await Promise.all(Array.from({ length: count }, () => new Promise<void>((done, failed) => {
    const worker = new Worker(new URL("./worker.ts", import.meta.url), { workerData: { task, corpus } });
    const more = () => {
      if (next < order.length) return worker.postMessage({ index: order[next], c: all[order[next++]] });
      worker.postMessage(null);
      done();
    };
    worker.on("message", ({ index, result }: { index: number; result: T }) => { results[index] = result; more(); });
    worker.on("error", failed);
    more();
  })));
  return results;
}

/** One address in a worker. */
export async function workOn(task: "compare" | "prove", corpus: string, c: Case, data: GameData): Promise<Outcome | Proof> {
  const stored = readAnswer(corpus, c.name);
  if (task === "compare") return compareCase(c, data, async () => stored);
  return proveCase(c, data, stored!.answer);
}

export const prove = (corpus: string, filter: string) => inParallel<Proof>("prove", corpus, cases(corpus).filter((c) => c.name.includes(filter)));

/** One address on both sides. `answer` is a stored answer or asks the server. */
export async function compareCase(c: Case, data: GameData, answer: (request: unknown, page: Page) => Promise<StoredAnswer | null>): Promise<Outcome> {
  try {
    const page = pageOf(c, data);
    const input = raidFromPage(page);
    const request = toRaidFight(input);
    const stored = await answer(request, page);
    if (!stored) return { ...c, differences: [], problem: "no stored answer: record it" };
    if (JSON.stringify(stored.request) !== JSON.stringify(request)) return { ...c, differences: [], problem: "the request has changed: record the answer again" };
    const { differences, own } = await play(page, stored.answer, data, []);
    return { ...c, differences, own, server: serverAverages(stored.answer, input.trainers) };
  } catch (error) {
    return { ...c, differences: [], problem: String(error instanceof Error ? error.message : error) };
  }
}

export async function compareStored(corpus: string): Promise<Outcome[]> {
  return inParallel<Outcome>("compare", corpus, cases(corpus));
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
