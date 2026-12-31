/**
 * The Solo Multi-simulator against the server: averages only, because its battles are played in
 * steps of half a second and have no list of hits with their own times.
 *
 *   node ... lib/pokebattler/parity/solo.ts [stored|live|record] [text]     (npm run parity:solo)
 */
import { PoGoAPI } from "../../PoGoAPI";
import { RAID_TIERS, movesOf, toRaidAnswer, toRaidFight } from "../mapping";
import { ownSoloSummary, serverSoloSummary, soloRaidFromPage, type SoloSummary } from "../solo";
import { firstVisit, pageFromAddress, type Page } from "./pages";
import { ask, loadGameData, used } from "./run";
import { cases, readAnswer, readGameData, writeAnswer, writeGameData } from "./store";

const CORPUS = "raid-solo-multisim";
/** How long a Catch Tank stays on the server: STAY=2 for up to two fast attacks. Only for "live". */
const STAY = process.env.STAY ? Number(process.env.STAY) : "worth";

/** The roles of a case. The address does not hold them: "ct2-..." is a team whose second Pokémon is a Catch Tank. */
export function rolesOf(name: string, page: Page): string[] {
  const tank = Number(/^ct(\d)-/.exec(name)?.[1] ?? 0) - 1;
  return page.attacker.map((_, i) => (i === tank ? "ct" : page.avoidCharged ? "dpsd" : "dps"));
}

/** As the button calls it. Its random numbers come from the clock (RaidStatus.rngSeed), so the clock is the seed. */
export async function ownSoloBattles(page: Page, types: any[], roles: string[], runs: number) {
  const { now } = Date;
  try {
    const battles = [];
    for (let seed = 1; seed <= runs; seed++) {
      Date.now = () => seed * 7919;
      const { success, totalTDO, log } = await PoGoAPI.RaidSimulatorSTATUS(
        page.attacker, page.defender, page.quickMove, page.chargedMove, page.secondChargedMove, page.quickMoveDefender, page.chargedMoveDefender,
        page.attackerStats, page.defenderStats, page.raidMode, page.bonusAttacker, page.bonusDefender, page.attacker.length, types, false,
        page.relobbyTime, page.raidMode.endsWith("shadow"), 1, false, page.boost, false, null, roles,
      );
      battles.push({ success, totalTDO, seconds: log[log.length - 1]?.turn ?? 0 });
    }
    return battles;
  } finally {
    Date.now = now;
  }
}

async function main() {
  const [mode = "stored", filter = ""] = process.argv.slice(2);
  const runs = Number(process.env.RUNS ?? 200);
  firstVisit();
  const all = cases(CORPUS);
  const data = mode === "stored" ? readGameData(CORPUS) : await loadGameData();
  if (mode === "record") writeGameData(CORPUS, used(data, all));
  const share = (s: SoloSummary) => `${(s.winRatio * 100).toFixed(0)} % won, ${((s.damage / s.bossHp) * 100).toFixed(1)} % of the boss${s.wonInMs === null ? "" : `, won in ${(s.wonInMs / 1000).toFixed(1)} s`}`;
  for (const c of all.filter((x) => x.name.includes(filter))) {
    try {
      const page = pageFromAddress(c.address, data);
      const roles = rolesOf(c.name, page);
      const input = soloRaidFromPage(page, roles, STAY);
      const request = toRaidFight(input);
      const stored = mode === "stored" ? readAnswer(CORPUS, c.name) : await ask(request, movesOf(input));
      if (!stored) throw new Error("no stored answer: record it");
      if (mode === "record") writeAnswer(CORPUS, c.name, stored);
      if (JSON.stringify(stored.request) !== JSON.stringify(request)) throw new Error("the request has changed: record the answer again");
      const own = ownSoloSummary(await ownSoloBattles(page, data.types, roles, runs), RAID_TIERS[page.raidMode].hp);
      const server = serverSoloSummary(toRaidAnswer(input, stored.answer));
      console.log(`${c.name}: ${share(own)} / ${share(server)} (damage ${((server.damage / own.damage - 1) * 100).toFixed(1)} %)`);
    } catch (error) {
      console.log(`${c.name}: ${error instanceof Error ? error.message : error}`);
    }
  }
}

if (process.argv[1]?.endsWith("parity/solo.ts")) await main();
