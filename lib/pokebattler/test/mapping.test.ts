import assert from "node:assert/strict";
import { test } from "node:test";
import {
  RAID_TIERS,
  UnsupportedError,
  movesOf,
  partySize,
  toRaidAnswer,
  toRaidFight,
  toServerEffects,
  toServerFriendship,
  toServerMove,
  toServerPokemon,
  toServerRejoin,
  toServerWeather,
} from "../mapping";
import type { RaidInput, TeamPokemon } from "../types";

const RAIKOU: TeamPokemon = {
  pokemonId: "RAIKOU_SHADOW_FORM", level: 40, cpMultiplier: 0.7903, attackIv: 15, defenseIv: 14, staminaIv: 13,
  fastMove: "THUNDER_SHOCK_FAST", chargedMove: "WILD_CHARGE",
};
const RAID: RaidInput = {
  team: { pokemon: [RAIKOU, { ...RAIKOU, pokemonId: "KYOGRE_PRIMAL" }], friendship: 4 },
  trainers: 3,
  boss: { pokemonId: "KYOGRE", fastMove: "WATERFALL_FAST", chargedMove: "SURF", cpMultiplier: 0.79 },
  raidMode: "raid-t5", weather: "RAINY", dodgeCharged: false, partyPower: true, relobbySeconds: 8,
  adventureEffect: "blade", usePurifiedGems: true,
};
const raid = (change: Partial<RaidInput>): any => toRaidFight({ ...RAID, ...change });

test("every weather of the page has a server name, an unknown one is refused", () => {
  const names = ["EXTREME", "SUNNY", "WINDY", "RAINY", "FOG", "PARTLY_CLOUDY", "CLOUDY", "SNOW"].map(toServerWeather);
  assert.deepEqual(names, ["NO_WEATHER", "CLEAR", "WINDY", "RAINY", "FOG", "PARTLY_CLOUDY", "OVERCAST", "SNOW"]);
  assert.throws(() => toServerWeather("HAIL"), UnsupportedError);
});

test("friendship 0 to 5, anything else is none", () => {
  assert.equal(toServerFriendship(5), "FRIENDSHIP_LEVEL_5");
  assert.equal(toServerFriendship("3" as unknown as number), "FRIENDSHIP_LEVEL_3");
  for (const none of [0, -1, 6, NaN]) assert.equal(toServerFriendship(none), "FRIENDSHIP_LEVEL_0");
});

test("only level 1 of a + move has another name", () => {
  assert.equal(toServerMove("SURF_PLUS_1"), "SURF_PLUS");
  assert.equal(toServerMove("SURF_PLUS_3"), "SURF_PLUS_3");
  assert.equal(toServerMove("SURF"), "SURF");
});

test("Party Power needs two trainers and counts up to four", () => {
  assert.deepEqual([1, 2, 3, 4, 9].map((n) => partySize(true, n)), [1, 2, 3, 4, 4]);
  assert.equal(partySize(false, 4), 1);
});

test("adventure effects", () => {
  assert.deepEqual(toServerEffects("none"), []);
  assert.deepEqual(toServerEffects("bash"), ["BEHEMOTH_BASH"]);
  assert.throws(() => toServerEffects("dynamic"), UnsupportedError);
});

test("a Pokémon keeps its level, IVs and moves; a second charged move only when it has one", () => {
  const body = toServerPokemon({ ...RAIKOU, level: 40.5 }, 2);
  assert.deepEqual(body, {
    pokemonId: "RAIKOU_SHADOW_FORM", level: "40.5", cpMultiplier: 0.7903, individualAttack: 15, individualDefense: 14, individualStamina: 13,
    move1: "THUNDER_SHOCK_FAST", move2: "WILD_CHARGE", friendLevel: "FRIENDSHIP_LEVEL_2",
  });
  assert.equal(toServerPokemon({ ...RAIKOU, secondChargedMove: "SHADOW_BALL" }, 0).move3, "SHADOW_BALL");
});

test("an unknown level and Pokémon that only this site has are refused", () => {
  assert.throws(() => toServerPokemon({ ...RAIKOU, cpMultiplier: undefined as unknown as number }, 0), UnsupportedError);
  assert.throws(() => toServerPokemon({ ...RAIKOU, pokemonId: "BAXCALIBUR_SHADOW_FORM" }, 0), UnsupportedError);
});

test("every raid mode of the page but gym battles", () => {
  for (const mode of Object.keys(RAID_TIERS)) assert.equal(raid({ raidMode: mode }).defenders[0].boss, RAID_TIERS[mode].tier);
  assert.equal(RAID_TIERS["raid-primal"].tier, "RAID_LEVEL_MEGA_5");
  assert.throws(() => raid({ raidMode: "normal" }), UnsupportedError);
});

test("the other trainers bring the same team, party and effect", () => {
  const fight = raid({});
  assert.equal(fight.assistants.length, 2);
  assert.deepEqual(fight.assistants[1].attackers, fight.attackers);
  assert.equal(fight.assistants[1].numParty, 3);
  assert.deepEqual(fight.assistants[1].adventureEffects, ["BEHEMOTH_BLADE"]);
  assert.deepEqual(fight.primalAssistants, ["KYOGRE_PRIMAL"]);
  const solo = raid({ trainers: 1 });
  assert.equal(solo.assistants, undefined);
  assert.equal(solo.primalAssistants, undefined);
  assert.equal(solo.numParty, 1);
});

test("gems only in Shadow Raids, an explicit lobby only in Super Mega Raids", () => {
  assert.equal(raid({}).usePurifiedGems, undefined);
  assert.equal(raid({ raidMode: "raid-t5-shadow" }).usePurifiedGems, true);
  assert.equal(raid({ raidMode: "raid-t5-shadow", usePurifiedGems: false }).usePurifiedGems, undefined);
  const mega = raid({ raidMode: "raid-t7-supermega", trainers: 8 });
  assert.deepEqual(mega.superMegaLobby, { trainers: 8, megaTrainers: 8, assistantsSwapToMega: true });
  assert.equal(mega.assistants, undefined);
});

test("a boss without a chosen move attacks with random moves", () => {
  const fight = raid({ boss: { ...RAID.boss, fastMove: null, chargedMove: null } });
  assert.deepEqual([fight.defenders[0].move1, fight.defenders[0].move2], ["RANDOM", "RANDOM"]);
  assert.deepEqual(movesOf({ ...RAID, boss: { fastMove: null, chargedMove: "SURF_PLUS_1" } }).at(-1), "SURF_PLUS");
});

test("a won raid: the time is the battle's", () => {
  const answer = toRaidAnswer(RAID, {
    win: true, winRatio: 1, numSims: 100, totalCombatTime: 200_000, effectiveCombatTime: 590_000, deaths: 7, effectiveDeaths: 21, power: 0.5,
    combatants: [
      { combatantInfo: { type: "COMBATANT_ATTACKER" }, damageDealt: 500, combatTime: 20_000, endHp: -3, maxHp: 170 },
      { combatantInfo: { type: "COMBATANT_ATTACKER", group: 1 }, damageDealt: 999, combatTime: 20_000, endHp: -3, maxHp: 170 },
      { combatantInfo: { type: "COMBATANT_DEFENDER" }, endHp: 0, maxHp: 15000 },
    ],
  });
  assert.equal(answer.timeToWinMs, 200_000);
  assert.equal(answer.damage, 15000);
  assert.equal(answer.deaths, 7);
  assert.equal(answer.relobbies, 3);
  assert.equal(answer.typicalBattle.won, true);
  assert.deepEqual(answer.typicalBattle.pokemon[0], { slot: 0, pokemonId: "RAIKOU_SHADOW_FORM", damage: 500, dps: 25, deaths: 1 });
});

test("a lost raid: the time is an estimate for the whole lobby, the damage that of the timer", () => {
  const answer = toRaidAnswer(RAID, { numSims: 100, totalCombatTime: 300_000, effectiveCombatTime: 1_200_000, effectiveDeaths: 30, power: 0.25 });
  assert.equal(answer.winRatio, 0);
  assert.equal(answer.timeToWinMs, 400_000);
  assert.equal(answer.deaths, 10);
  assert.equal(answer.damage, 11250);
  assert.equal(answer.typicalBattle.won, false);
});

test("an empty answer is an error, never a result", () => {
  assert.throws(() => toRaidAnswer(RAID, {}));
  assert.throws(() => toRaidAnswer(RAID, { numSims: 100, totalCombatTime: 0, effectiveCombatTime: 0 }));
});

test("the attack sequence adds up damage, starts again after a relobby and leaves out hits on nobody", () => {
  const me = { type: "COMBATANT_ATTACKER" };
  const boss = { type: "COMBATANT_DEFENDER" };
  const { log } = toRaidAnswer({ ...RAID, trainers: 1 }, {
    numSims: 1, totalCombatTime: 1, effectiveCombatTime: 1, power: 1,
    combatants: [{ combatantInfo: me, maxHp: 170 }],
    combatResult: [
      { attacker: me, defender: boss, damage: 5, attackMove: "THUNDER_SHOCK_FAST", currentTime: 500, energy: 7 },
      { attacker: me, defender: boss, damage: 6, attackMove: "WILD_CHARGE", currentTime: 900 },
      { attacker: boss, defender: me, damage: 170, attackMove: "SURF", currentTime: 1000, energy: 50 },
      { attacker: me, defender: boss, attackMove: "REVIVE", currentTime: 1000 },
      { attacker: me, defender: boss, attackMove: "REJOIN", currentTime: 2000 },
      { attacker: boss, defender: me, damage: 30, attackMove: "SURF", currentTime: 8000 },
      { attacker: boss, defender: me, damage: 20, attackMove: "SURF", currentTime: 9000 },
    ],
  }).typicalBattle;
  assert.deepEqual(log.map((e) => e.stackedDamage ?? e.relobby), [5, 11, 170, false, true, 20]);
  assert.equal(log[1].health, 15000);
  assert.equal(log[2].health, 170);
});

test("the energy bug is played only when the page asks for it, and not with dodging", () => {
  assert.equal(raid({}).strategy, "LEGACY_RAID_STRATEGY");
  assert.equal(raid({ energyResolveBug: true }).strategy, "CINEMATIC_ATTACK_WHEN_POSSIBLE");
  assert.equal(raid({ energyResolveBug: true, dodgeCharged: true }).strategy, "DODGE_SPECIALS");
});

test("the relobby counts from the faint; the server adds a second to it", () => {
  assert.equal(toServerRejoin(8), 7000);
  assert.equal(toServerRejoin(0), 1);
  assert.equal(raid({ relobbySeconds: 10 }).rejoinMs, 9000);
});

test("one trainer: the fainted Pokémon are the average, not the whole number", () => {
  const won = { win: true, winRatio: 1, numSims: 100, totalCombatTime: 60_000, effectiveCombatTime: 60_000, deaths: 1, effectiveDeaths: 1.84, power: 1.5 };
  assert.equal(toRaidAnswer({ ...RAID, trainers: 1 }, won).deaths, 1.84);
});

test("Super Mega: the server puts the Mega last, the page keeps its places", () => {
  const input: RaidInput = { ...RAID, trainers: 1, raidMode: "raid-t7-supermega", team: { ...RAID.team, pokemon: [{ ...RAIKOU, pokemonId: "MANECTRIC_MEGA" }, RAIKOU] } };
  const { pokemon } = toRaidAnswer(input, {
    numSims: 1, totalCombatTime: 1, effectiveCombatTime: 1, power: 1,
    combatants: [
      { combatantInfo: { type: "COMBATANT_ATTACKER" }, damageDealt: 100, endHp: 1 },
      { combatantInfo: { type: "COMBATANT_ATTACKER", index: 1 }, damageDealt: 900, endHp: 1 },
    ],
  }).typicalBattle;
  assert.deepEqual(pokemon.map((p) => p.damage), [900, 100]);
});
