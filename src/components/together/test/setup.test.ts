import assert from "node:assert/strict";
import { test } from "node:test";
import { data } from "../../../../multiplayer/test/battles";
import { botTeam, cleanName, draftFrom, finished, isCustom, missing, newSeed, readTeam, seatName, toSetup, withTrainers } from "../setup";
import { readKeys } from "../keys";

/** An address as the Max battle calculator writes it. */
const place = (at: string, id: string, more = "") => `attacker${at}=${id}&attacker_fast_attack${at}=TACKLE_FAST&attacker_cinematic_attack${at}=BODY_SLAM&attacker_stats${at}=40,15,14,13&attacker_max_moves${at}=3,2,0${more}`;
const params = (text: string) => new URLSearchParams(text);
const calculator = params([
  "num_members=2", "raid_mode=raid-t3-dmax", "weather=RAINY", "defender=CRYOGONAL", "defender_fast_attack=AURORA_BEAM", "defender_cinematic_attack=NIGHT_SLASH",
  place("11", "A", "&attacker_cinematic_attack11_2=HYPER_BEAM"), place("12", "B"), place("13", "C"), place("21", "D"),
  "strategy=dmg,tank,dmg,dmg", "shroom=true,false,false,false", "friendship=3,9,0,0", "adv_effect=blade,nonsense,none,none",
].join("&"));

test("a battle from the calculator", () => {
  const draft = draftFrom(calculator);
  assert.equal(missing(draft), null);
  const setup = toSetup(draft, "Ann", 7, data);
  assert.deepEqual(setup.boss, { pokemonId: "CRYOGONAL", fastMove: "AURORA_BEAM", chargedMove: "NIGHT_SLASH" });
  assert.equal(setup.raidMode, "raid-t3-dmax");
  assert.equal(setup.weather, "RAINY");
  assert.equal(setup.seed, 7);
  const [me, bot] = setup.seats;
  assert.deepEqual(me.team[0], { pokemonId: "A", stats: [40, 15, 14, 13], fastMove: "TACKLE_FAST", chargedMove: "BODY_SLAM", secondChargedMove: "HYPER_BEAM", maxMoves: [3, 2, 0] });
  assert.deepEqual([me.name, me.bot, me.role, me.friendship, me.mushroom, me.adventureEffect], ["Ann", false, undefined, 3, true, "blade"]);
  assert.deepEqual([bot.name, bot.bot, bot.role, bot.friendship, bot.mushroom, bot.adventureEffect], ["", true, "tank", 5, undefined, undefined]);
  // Its team in the calculator is not complete, so it gets one for its role.
  assert.equal(bot.team.length, 3);
  assert.notDeepEqual(bot.team, me.team);
  for (const member of bot.team) {
    assert.deepEqual(member.stats, [40, 15, 15, 15]);
    assert.deepEqual(member.maxMoves, [2, 2, 2]);
  }
});

test("a bot takes its team from the calculator, or one for its role at its level", () => {
  const whole = new URLSearchParams(calculator);
  for (const [slot, id] of [["22", "E"], ["23", "F"]]) for (const [key, value] of params(place(slot, id))) whole.set(key, value);
  const draft = draftFrom(whole);
  const [, bot] = draft.seats;
  assert.equal(bot.roleTeam, false);
  assert.deepEqual(botTeam(draft, bot, data)?.map((m) => m.pokemonId), ["D", "E", "F"]);
  const own = botTeam(draft, { ...bot, roleTeam: true, level: 50, maxLevel: 3 }, data);
  assert.deepEqual(own?.map((m) => [m.stats[0], m.maxMoves]), Array(3).fill([50, [3, 3, 3]]));
  assert.equal(botTeam({ ...draft, boss: { pokemonId: "", fastMove: "", chargedMove: "" } }, { ...bot, roleTeam: true }, data), null);
  assert.equal(botTeam({ ...draft, boss: { ...draft.boss, pokemonId: "NOBODY" } }, { ...bot, roleTeam: true }, data), null);
});

test("a battle from scratch says what is missing", () => {
  const draft = draftFrom(params(""));
  assert.equal(draft.seats.length, 4);
  assert.deepEqual(draft.seats.map((s) => s.role), ["attack", "tank", "heal", "attack"]);
  assert.match(missing(draft) ?? "", /boss/);
  const withBoss = { ...draft, boss: { pokemonId: "X", fastMove: "A", chargedMove: "B" } };
  assert.match(missing(withBoss) ?? "", /three Pokémon/);
  assert.throws(() => toSetup(withBoss, "Ann", 1, data));
});

test("values in the address that cannot be", () => {
  const draft = draftFrom(params(`raid_mode=raid-custom-dmax&weather=HAIL&num_members=99&defender=X&helper_bonus=-3&${place("11", "A")}&attacker_stats11=900,x,-1,15&attacker_max_moves11=0,7,x`));
  assert.equal(draft.raidMode, "raid-t1-dmax");
  assert.equal(draft.weather, "EXTREME");
  assert.equal(draft.seats.length, 4);
  assert.equal(draft.helpers, 0);
  assert.ok(isCustom(params("raid_mode=raid-custom-gmax")));
  const wrong = params(place("11", "A"));
  wrong.set("attacker_stats11", "900,x,-1,15");
  wrong.set("attacker_max_moves11", "0,7,x");
  const [member] = draftFrom(wrong).seats[0].team;
  assert.deepEqual(member?.stats, [51, 15, 0, 15]);
  assert.deepEqual(member?.maxMoves, [1, 3, 0]);
});

test("more and fewer trainers", () => {
  const draft = draftFrom(calculator);
  assert.equal(withTrainers(draft, 1).seats.length, 1);
  const four = withTrainers(draft, 4);
  assert.equal(four.seats[1], draft.seats[1]);
  assert.equal(four.seats[2].role, "heal");
});

test("names, seeds and the saved team", () => {
  assert.equal(cleanName("  Ann \n  B  "), "Ann B");
  assert.equal(cleanName("x".repeat(50)).length, 20);
  assert.equal(newSeed(() => 0), 1);
  const setup = toSetup(draftFrom(calculator), "Ann", 1, data);
  assert.deepEqual([seatName(setup, 0, 0), seatName(setup, 0, 1), seatName(setup, 1, 0)], ["You", "Ann", "Bot 2"]);
  assert.deepEqual(finished(readTeam(JSON.stringify(setup.seats[0].team))), setup.seats[0].team);
  for (const bad of [null, "", "{", "[1,2]", '[{"pokemonId":5}]']) assert.deepEqual(readTeam(bad), [null, null, null]);
});

test("the keys of the raid player count here too", () => {
  const usual = readKeys(null);
  assert.equal(usual.actionOf("w"), "fast");
  assert.equal(usual.actionOf("s"), "orb");
  assert.equal(usual.nameOf("dodge"), "A/D");
  const own = readKeys(JSON.stringify({ fastAttack: " ", dodgeLeft: "s" }));
  assert.equal(own.actionOf(" "), "fast");
  assert.equal(own.actionOf("w"), undefined);
  assert.equal(own.actionOf("S"), "dodge");
  assert.equal(own.actionOf("x"), "orb");
  assert.equal(readKeys("not json").actionOf("q"), "charged");
});
