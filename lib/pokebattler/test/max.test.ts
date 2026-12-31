import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { UnsupportedError } from "../mapping";
import { playedMaxLevels, toMaxAnswer, toMaxFight, toMaxLog, toRoles, type MaxInput, type MaxPokemon, type MaxTrainer, type ServerMaxResult } from "../max";
import { ownMaxSummary } from "../max-page";
import { compareMaxCorpus } from "../parity/max-run";

const localStorageBefore = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
beforeEach(() => {
  Object.defineProperty(globalThis, "localStorage", { configurable: true, writable: true, value: { getItem: () => null } });
});
afterEach(() => {
  if (localStorageBefore) Object.defineProperty(globalThis, "localStorage", localStorageBefore);
});

const pokemon = (pokemonId: string, max = { attack: 3, guard: 2, spirit: 1 }): MaxPokemon => ({
  pokemonId, fastMove: "MUD_SLAP_FAST", chargedMove: "DRILL_RUN", level: 40, cpMultiplier: 0.7903, attackIv: 15, defenseIv: 14, staminaIv: 13, max,
});
const trainer = (change: Partial<MaxTrainer> = {}): MaxTrainer => ({
  pokemon: [pokemon("EXCADRILL"), pokemon("METAGROSS"), pokemon("BLISSEY")],
  strategy: "dmg", places: { attacker: 0, guard: 1, healer: 2 }, friendship: 0, mushroom: false, adventureEffect: "none", ...change,
});
const battle = (change: Partial<MaxInput> = {}): MaxInput => ({
  trainers: [trainer()],
  boss: { pokemonId: "RAIKOU", spreadMove: "THUNDERBOLT", targetMove: "WILD_CHARGE", hp: 25000, cpMultiplier: 0.8 },
  raidMode: "raid-t5-dmax", weather: "EXTREME", helpers: 0, prioritiseEnergy: false, ...change,
});

test("one trainer: exactly this team, this boss, no invented helpers", () => {
  const fight = toMaxFight(battle()) as any;
  assert.equal(fight.assistants, undefined);
  assert.equal(fight.randomAssistants, undefined);
  assert.equal(fight.partySwapStrategy, "SWAP_ROLE_BASED");
  assert.deepEqual(fight.resolvedBossStats, { hasStats: true, hp: 25000, cpm: 0.8 });
  assert.equal(fight.defenders[0].boss, "RAID_LEVEL_5_MAX");
  assert.equal(fight.defenders[0].cpMultiplier, 0.8);
  assert.deepEqual([fight.defenders[0].move1, fight.defenders[0].move2], ["THUNDERBOLT", "WILD_CHARGE"]);
  assert.deepEqual(fight.attackers.map((a: any) => [a.dynamax, a.maxPowerLevel, a.maxShieldLevel, a.maxHealLevel]), Array(3).fill([true, 3, 2, 1]));
  assert.equal(fight.maxOverrides, undefined);
});

test("every other trainer is one assistant with settings of its own", () => {
  const fight = toMaxFight(battle({ trainers: [trainer(), trainer({ strategy: "tank", mushroom: true }), trainer({ strategy: "heal" }), trainer({ adventureEffect: "blade" })] })) as any;
  assert.equal(fight.assistants.length, 3);
  assert.equal(fight.maxMushroom, undefined);
  assert.equal(fight.assistants[0].maxMushroom, true);
  assert.deepEqual(fight.assistants[0].attackerMaxRoles, ["ROLE_DPS", "ROLE_TANK", "ROLE_ANY"]);
  assert.deepEqual(fight.assistants[1].attackerMaxStrategies, ["POWER_ONLY", "POWER_ONLY", "HEAL_ONLY"]);
  assert.equal(fight.assistants[2].adventureEffects.length, 1);
});

test("roles: who neither attacks, guards nor heals defends", () => {
  assert.deepEqual(toRoles(trainer()).roles, ["ROLE_DPS", "ROLE_ANY", "ROLE_ANY"]);
  assert.deepEqual(toRoles(trainer({ strategy: "tank" })), { roles: ["ROLE_DPS", "ROLE_TANK", "ROLE_ANY"], strategies: ["POWER_ONLY", "SHIELD_UNTIL_CAPPED", "POWER_ONLY"] });
});

test("the Dynamax Cannon raises Max moves by one level, up to 4, and not for Zacian and Zamazenta", () => {
  assert.deepEqual(playedMaxLevels(pokemon("EXCADRILL"), "cannon"), { attack: 4, guard: 3, spirit: 2 });
  assert.deepEqual(playedMaxLevels(pokemon("ZACIAN_CROWNED_SWORD_FORM"), "cannon"), { attack: 3, guard: 2, spirit: 1 });
  assert.deepEqual(playedMaxLevels(pokemon("EXCADRILL"), "none"), { attack: 3, guard: 2, spirit: 1 });
});

test("a boss of the player's own: his attack multiplier replaces the one of the tier", () => {
  const custom = (toMaxFight(battle({ raidMode: "raid-custom-dmax", boss: { ...battle().boss, custom: { attackMultiplier: 3, energyMultiplier: 5 } } })) as any).maxOverrides;
  assert.equal(custom.customAtkMult, 1.5);
  assert.equal(custom.customEnergyGainMult, 5);
  assert.equal(custom.customHp, 25000);
});

test("what the server does not have is refused, not guessed", () => {
  for (const change of [{ helpers: 1 }, { prioritiseEnergy: true }, { raidMode: "raid-t6-gmax-standard" }, { trainers: [] }, { trainers: Array(5).fill(trainer()) }]) {
    assert.throws(() => toMaxFight(battle(change)), UnsupportedError);
  }
});

const BOSS = { type: "COMBATANT_DEFENDER" };
const me = (group = 0, index = 0) => ({ type: "COMBATANT_ATTACKER", group, index });
const ROWS: ServerMaxResult["combatResult"] = [
  { attacker: me(), defender: BOSS, attackMove: "MUD_SLAP_FAST", damage: 1000, currentTime: 1500, energy: 13, dynamaxEnergy: 32 },
  { attacker: BOSS, defender: me(), attackMove: "WILD_CHARGE", damage: 20, currentTime: 9000, dodgePercent: 0.5 },
  { attacker: me(), attackMove: "DYNAMAX_ORB", currentTime: 15250, dynamaxEnergy: 100 },
  { attacker: me(), attackMove: "DYNAMAX_START", currentTime: 250, phase: 1 },
  { attacker: me(), defender: BOSS, attackMove: "MAX_QUAKE3", damage: 4000, currentTime: 12498, phase: 1 },
  { attacker: me(1, 2), defender: me(0), attackMove: "MAX_HEAL1", heal: 10, currentTime: 12498, phase: 1 },
  { attacker: me(1, 2), defender: me(1, 2), attackMove: "MAX_HEAL1", heal: 10, currentTime: 12498, phase: 1 },
  { attacker: BOSS, defender: me(), attackMove: "DYNAMAX_ENRAGE", currentTime: 270248 },
  { attacker: BOSS, defender: me(1, 2), attackMove: "DYNAMAX_ENRAGE", damage: 1, currentTime: 270248 },
  { attacker: me(), attackMove: "REVIVE", currentTime: 280000 },
  { attacker: me(1, 2), defender: BOSS, attackMove: "MUD_SLAP_FAST", damage: 20000, currentTime: 290000 },
  { attacker: BOSS, attackMove: "REVIVE", currentTime: 290002 },
];

test("the battle as an attack sequence: time stands still in a Max phase, one line for one heal", () => {
  const { log, phases } = toMaxLog(battle({ trainers: [trainer(), trainer()] }), { combatResult: ROWS } as ServerMaxResult);
  assert.equal(phases, 1);
  assert.equal(log.filter((e) => e.heal).length, 1);
  assert.equal(log.find((e) => e.move === "MAX_QUAKE3")?.turn, 15250);
  assert.equal(log.filter((e) => e.enraged).length, 1);
  assert.equal(log.filter((e) => e.dodge).length, 1);
  assert.equal(log.filter((e) => e.attacker === "attacker" && e.relobby === false).length, 1);
  assert.deepEqual(log.at(-1), { turn: 290002, attacker: "defender", relobby: false });
});

test("a lost battle: the time to win is projected from the HP that was taken", () => {
  const answer = toMaxAnswer(battle({ trainers: [trainer(), trainer()] }), { totalCombatTime: 300000, numSims: 30, winRatio: 0.5, lobbyBossHealthRemoved: 0.75, combatResult: ROWS } as ServerMaxResult);
  assert.equal(answer.timeToWinMs, 400000);
  assert.equal(answer.damage, 18750);
  assert.equal(answer.battles, 30);
  assert.deepEqual(answer.typicalBattle.damage, [[5000, 0, 0], [0, 0, 20000]]);
  assert.throws(() => toMaxAnswer(battle(), {} as ServerMaxResult));
});

test("the site's own battle in the same numbers", () => {
  const own = ownMaxSummary({ time: 200000, win: false, dynamaxPhases: 4, attackerDamage: [[5000, 0, 0], [5000, 0, 0]], attackerFaints: [[true, true, false], [false, false, false]] }, 20000, "raid-t5-dmax");
  assert.deepEqual([own.timeToWinMs, own.deaths, own.maxPhases, own.timeLimitMs, own.battles], [400000, 2, 4, 400000, 1]);
});

// The groups of docs/COMPARISON-max-battles.md. A new one is a new difference: explain it there first.
const KNOWN = new Set([
  "damage: boss, targeted attack, dodged", "damage: boss, targeted attack, dodged, desperate", "damage: boss, spread attack, desperate", "damage: announcement of the boss",
  "damage: own fast hit", "damage: own charged hit", "damage: Max Attack",
  "energy: Max energy of the first hits after a Max phase (most in one battle)", "energy: own energy after a hit in the moment a Max phase starts",
  "timing: pause of the boss, spread to targeted", "timing: pause of the boss, targeted to spread", "timing: pause of the boss, targeted to targeted",
  "timing: pause of the boss after a Max phase, spread", "timing: pause of the boss after a Max phase, targeted", "timing: first attack of the boss", "timing: boss gets desperate", "timing: boss attacks get stronger",
]);

test("stored battles: no difference of mechanics that is not in the document", async () => {
  process.env.RUNS = "1";
  const outcomes = await compareMaxCorpus("stored", "same-");
  assert.equal(outcomes.length, 10);
  assert.deepEqual(outcomes.filter((o) => o.problem), []);
  const mechanics = outcomes.flatMap((o) => o.differences.filter((d) => d.step !== "phases" && d.step !== "result").map((d) => `${d.step}: ${d.what}`));
  assert.deepEqual([...new Set(mechanics)].filter((m) => !KNOWN.has(m)), []);
});
