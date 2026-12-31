import assert from "node:assert/strict";
import { test } from "node:test";
import { UnsupportedError, onPage, partySize, toRaidAnswer, toRaidFight } from "../mapping";
import { ownSoloSummary, serverSoloSummary, soloRaidFromPage } from "../solo";
import { rolesOf } from "../parity/solo";
import type { RaidAnswer } from "../types";
import { firstVisit, ownBattles, pageFromAddress } from "../parity/pages";
import { ownBattle, serverAverages } from "../parity/steps";
import { cases, readAnswer, readGameData } from "../parity/store";
import { raidFromPage } from "../page";
import { stoppedEarlyNotes } from "../limits";

firstVisit();
const data = readGameData("raid-several-teams");
const addresses = new Map(cases("raid-several-teams").map((c) => [c.name, c.address]));
const page = (name: string) => pageFromAddress(addresses.get(name) as string, data);

test("every other trainer goes to the server with the whole team, friendship and party", () => {
  const fight = toRaidFight(raidFromPage(page("friendship-3"))) as any;
  assert.equal(fight.assistants.length, 2);
  assert.equal(fight.attackers.length, 6);
  for (const other of fight.assistants) {
    assert.deepEqual(other.attackers, fight.attackers);
    assert.equal(other.friendLevel, "FRIENDSHIP_LEVEL_3");
    assert.equal(other.numParty, 1);
  }
});

test("20 trainers, and a party of at most 4", () => {
  assert.equal((toRaidFight(raidFromPage(page("trainers-20"))) as any).assistants.length, 19);
  const fight = toRaidFight(raidFromPage(page("party-5"))) as any;
  assert.equal(fight.numParty, 4);
  assert.ok(fight.assistants.every((a: any) => a.numParty === 4));
  assert.equal(partySize(true, 1), 1);
});

test("a Primal of the team helps from the bench only in a lobby", () => {
  const several = page("boost-primal-kyogre");
  assert.deepEqual((toRaidFight(raidFromPage(several)) as any).primalAssistants, ["KYOGRE_PRIMAL"]);
  assert.equal((toRaidFight(raidFromPage({ ...several, peopleCount: 1 })) as any).primalAssistants, undefined);
});

test("estimates of a lost battle are shared by all trainers", () => {
  const result = { winRatio: 0, effectiveCombatTime: 900_000, effectiveDeaths: 30, totalCombatTime: 300_000, numSims: 100, power: 0.3 };
  const { timeMs, deaths } = serverAverages(result, 3);
  assert.deepEqual([timeMs, deaths], [300_000, 10]);
  const answer = toRaidAnswer(raidFromPage(page("trainers-3")), result);
  assert.equal(answer.timeToWinMs, 300_000);
  assert.equal(Math.round(answer.damage), 13_500);
});

test("the own battle of several teams counts one trainer once", async () => {
  const p = page("trainers-3-tier-1");
  const [battle] = await ownBattles(p, data.types, 1);
  const lines = (battle.battleLog as any[]).filter((e) => e.attacker === "attacker" && e.move);
  const hits = ownBattle(p, battle).hits.filter((h) => h.kind === "own");
  assert.equal(new Set(hits.map((h) => h.at)).size, hits.length);
  assert.ok(lines.length > hits.length);
});

test("the Solo Multi-simulator asks for one trainer without party and friends", () => {
  const p = { ...page("friendship-3"), peopleCount: 5, partyPower: true };
  const input = soloRaidFromPage(p, Array(6).fill("dpsd"));
  assert.equal(input.trainers, 1);
  assert.equal(input.partyPower, false);
  assert.equal(input.team.friendship, 0);
  assert.equal(input.dodgeCharged, true);
  assert.equal((toRaidFight(input) as any).assistants, undefined);
  assert.throws(() => soloRaidFromPage(p, Array(6).fill("ct")), UnsupportedError);
  assert.throws(() => soloRaidFromPage(p, ["ct", "ct", "dps", "dps", "dps", "dps"]), UnsupportedError);
  assert.throws(() => soloRaidFromPage(p, ["dpsd", "dps"]), UnsupportedError);
});

test("a Catch Tank goes last to the server and back to its place on the page", () => {
  const input = soloRaidFromPage(page("team-mixed"), ["dps", "ct", "dps", "dps", "dps", "dps"]);
  const ids = input.team.pokemon.map((p) => p.pokemonId);
  const fight = toRaidFight(input) as any;
  assert.equal(input.catchTank, 1);
  assert.deepEqual(fight.soloTechniques, ["CATCH_TANK"]);
  assert.deepEqual(fight.attackers.map((a: any) => a.pokemonId), [0, 2, 3, 4, 5, 1].map((i) => ids[i]));
  const hit = (index: number) => ({ attacker: { type: "COMBATANT_ATTACKER", index }, defender: { type: "COMBATANT_DEFENDER" }, damage: 5, attackMove: "TACKLE_FAST", currentTime: 1000 });
  const seen = onPage(input, { combatResult: [hit(5), hit(1)] } as any).combatResult!.map((e) => e.attacker?.index);
  assert.deepEqual(seen, [1, 2]);
  assert.equal((toRaidFight(soloRaidFromPage(page("team-mixed"), Array(6).fill("dps"))) as any).soloTechniques, undefined);
});

test("the summary of the Solo Multi-simulator", () => {
  assert.deepEqual(ownSoloSummary([{ success: true, totalTDO: [400, 300], seconds: 90 }, { success: false, totalTDO: [200, 100], seconds: 180 }], 600), { battles: 2, winRatio: 0.5, damage: 450, bossHp: 600, wonInMs: 90000 });
  assert.equal(ownSoloSummary([{ success: false, totalTDO: [200], seconds: 180 }], 600).wonInMs, null);
  const server = { winRatio: 1, timeToWinMs: 95000 } as RaidAnswer;
  assert.equal(serverSoloSummary(server).wonInMs, 95000);
  assert.equal(serverSoloSummary({ ...server, winRatio: 0.9 }).wonInMs, null);
});

test("every address of both lists has a stored answer to today's request", () => {
  for (const corpus of ["raid-several-teams", "raid-solo-multisim"]) {
    const known = readGameData(corpus);
    for (const c of cases(corpus)) {
      const p = pageFromAddress(c.address, known);
      const input = corpus === "raid-solo-multisim" ? soloRaidFromPage(p, rolesOf(c.name, p)) : raidFromPage(p);
      assert.deepEqual(readAnswer(corpus, c.name)?.request, JSON.parse(JSON.stringify(toRaidFight(input))), c.name);
    }
  }
});

test("a battle the server stopped early is said as such", () => {
  const input = raidFromPage(page("team-size-1"));
  const answer = toRaidAnswer(input, readAnswer("raid-several-teams", "team-size-1")!.answer);
  assert.equal(answer.winRatio, 0);
  assert.ok(answer.timeToWinMs < answer.timeLimitMs);
  assert.equal(stoppedEarlyNotes(answer).length, 1);
  assert.deepEqual(stoppedEarlyNotes({ winRatio: 1, timeToWinMs: 100, timeLimitMs: 300 }), []);
  assert.deepEqual(stoppedEarlyNotes({ winRatio: 0, timeToWinMs: 400, timeLimitMs: 300 }), []);
});
