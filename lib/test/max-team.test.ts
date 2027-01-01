import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { before, test } from "node:test";
import { gunzipSync } from "node:zlib";
import { Calculator } from "../calculations";
import { BOT_LEVELS, BOT_MAX_LEVELS, TEAM_ROLES, botTeams, chooseTeam, jobsOf, maxPick, speciesOf, startsWith, type MaxBattle } from "../max-team";
import { checkSetup, compareValues } from "../multiplayer/engine";
import type { TeamMember } from "../multiplayer/types";
import { fit, readPokemonList } from "../pokebox/pokemon";
import { readyForMax } from "../pokebox/team";

const data = JSON.parse(gunzipSync(readFileSync(new URL("./max-game-data.json.gz", import.meta.url))).toString());
const battle = (raidMode: string, pokemonId: string, fastMove: string, chargedMove: string): MaxBattle => ({ raidMode, weather: "EXTREME", boss: { pokemonId, fastMove, chargedMove } });
const RAIKOU = battle("raid-t5-dmax", "RAIKOU", "THUNDERBOLT", "WILD_CHARGE");
const member = (pokemonId: string, fastMove: string, chargedMove: string, maxMoves: TeamMember["maxMoves"] = [1, 1, 1], level = 40): TeamMember =>
  ({ pokemonId, fastMove, chargedMove, secondChargedMove: null, stats: [level, 15, 15, 15], maxMoves });

before(() => {
  globalThis.localStorage = { getItem: () => null, setItem: () => undefined } as unknown as Storage;
});

test("every boss of every tier gets a playable team for each role, no species twice", () => {
  const modes = ["raid-t1-dmax", "raid-t2-dmax", "raid-t3-dmax", "raid-t4-dmax", "raid-t5-dmax", "raid-t6-gmax"];
  for (const raidMode of modes) {
    const bosses = Calculator.GetBossesFromBossList(raidMode).map((id) => data.pokemon.find((p: any) => p.pokemonId === id)).filter(Boolean);
    assert.ok(bosses.length > 0, raidMode);
    // Two of each tier, the first and the last of the list.
    for (const boss of new Set([bosses[0], bosses[bosses.length - 1]])) {
      const attacks = boss.cinematicMoves.filter((id: string) => id !== "RETURN" && id !== "FRUSTRATION" && id !== "STRUGGLE");
      if (!attacks.length) continue;
      const against = battle(raidMode, boss.pokemonId, attacks[0], attacks[1] ?? attacks[0]);
      const teams = botTeams(against, 40, 2, data);
      for (const { role } of TEAM_ROLES) {
        assert.equal(teams[role].length, 3, `${boss.pokemonId} ${role}`);
        assert.equal(new Set(teams[role].map((m) => speciesOf(m.pokemonId))).size, 3, `${boss.pokemonId} ${role}`);
        for (const m of teams[role]) assert.ok(Calculator.DynamaxPokemon.includes(m.pokemonId), m.pokemonId);
      }
      checkSetup({ kind: "max", ...against, seed: 1, seats: TEAM_ROLES.map(({ role }) => ({ name: "", bot: true, role, team: teams[role], friendship: 0 })) }, data);
    }
  }
});

test("the first Pokémon is the best one for the role", () => {
  const teams = botTeams(RAIKOU, 50, 3, data);
  const [attacker] = compareValues(RAIKOU, teams.attack, data);
  const [tank] = compareValues(RAIKOU, teams.tank, data);
  const [healer] = compareValues(RAIKOU, teams.heal, data);
  assert.ok(attacker && tank && healer);
  assert.ok(attacker.maxAttack.damage > tank.maxAttack.damage);
  assert.ok((tank.maxHp + tank.maxShield) / tank.fromBoss.everybody[0] > (attacker.maxHp + attacker.maxShield) / attacker.fromBoss.everybody[0]);
  assert.ok(healer.spirit > attacker.spirit && healer.spirit > tank.spirit);
});

test("level and Max level of the bots", () => {
  for (const level of BOT_LEVELS) for (const maxLevel of BOT_MAX_LEVELS) {
    for (const m of Object.values(botTeams(RAIKOU, level, maxLevel, data)).flat()) {
      assert.deepEqual(m.stats, [level, 15, 15, 15]);
      assert.deepEqual(m.maxMoves, [maxLevel, maxLevel, maxLevel]);
    }
  }
  assert.equal(botTeams(RAIKOU, 40, 2, data), botTeams({ ...RAIKOU }, 40, 2, data));
});

test("a small Pokebox: what there is, each Pokémon once, the same species twice", () => {
  const excadrill = member("EXCADRILL", "MUD_SLAP_FAST", "DRILL_RUN");
  const blissey = member("BLISSEY", "POUND_FAST", "HYPER_BEAM");
  assert.deepEqual(chooseTeam([], RAIKOU, "attack", data), []);
  assert.deepEqual(chooseTeam([blissey], RAIKOU, "attack", data), [0]);
  assert.deepEqual(chooseTeam([blissey, excadrill], RAIKOU, "attack", data), [1, 0]);
  const three = chooseTeam([excadrill, excadrill, excadrill, excadrill], RAIKOU, "attack", data);
  assert.equal(new Set(three).size, 3);
  // One without a move, or unknown here, is left out.
  assert.deepEqual(chooseTeam([{ ...blissey, chargedMove: "NO_MOVE" }, { ...blissey, pokemonId: "NOBODY" }, excadrill], RAIKOU, "heal", data), [2]);
});

test("locked Max moves do not help", () => {
  const locked = member("BLISSEY", "POUND_FAST", "HYPER_BEAM", [1, 0, 0], 50);
  const healer = member("VENUSAUR", "VINE_WHIP_FAST", "FRENZY_PLANT", [1, 0, 2]);
  const other = member("EXCADRILL", "MUD_SLAP_FAST", "DRILL_RUN", [3, 0, 0]);
  assert.equal(chooseTeam([locked, healer, other], RAIKOU, "heal", data)[0], 1);
  assert.equal(chooseTeam([member("BLISSEY", "POUND_FAST", "HYPER_BEAM", [1, 0, 0]), member("BLISSEY", "POUND_FAST", "HYPER_BEAM", [1, 3, 0])], RAIKOU, "tank", data)[0], 1);
});

test("custom battles of the calculator can be chosen for, an unknown boss cannot", () => {
  const box = [member("EXCADRILL", "MUD_SLAP_FAST", "DRILL_RUN"), member("BLISSEY", "POUND_FAST", "HYPER_BEAM")];
  for (const raidMode of ["raid-custom-dmax", "raid-custom-gmax"]) assert.equal(chooseTeam(box, { ...RAIKOU, raidMode }, "tank", data).length, 2);
  assert.throws(() => chooseTeam(box, { ...RAIKOU, boss: { ...RAIKOU.boss, pokemonId: "NOBODY" } }, "tank", data));
});

test("only Pokémon of a Pokebox that can Dynamax, are available and have their moves", () => {
  const entry = { pokemon: "BLISSEY", level: "33.5", individualAttack: 1, individualDefense: 14, individualStamina: 13, quickMove: "POUND_FAST", cinematicMove: "HYPER_BEAM", dynamax: true, maxPowerLevel: 2, maxShieldLevel: 0, maxHealLevel: 3 };
  const box = readPokemonList([
    { ...entry, id: 1 }, { ...entry, id: 2, dynamax: false }, { ...entry, id: 3, unavailable: true }, { ...entry, id: 4, quickMove: "NEW_FAST" }, { ...entry, id: 5, pokemon: "NOBODY" },
    { ...entry, id: 6, pokemon: "VENUSAUR", gigantamax: true, dynamax: false, quickMove: "VINE_WHIP_FAST", cinematicMove: "FRENZY_PLANT", cinematicMove2: "SOLAR_BEAM" },
  ]);
  const ready = readyForMax(box, (one) => fit(one, "max", { pokemonList: data.pokemon, allMoves: data.moves }).slot);
  assert.deepEqual(ready.map((one) => one.member), [
    { pokemonId: "BLISSEY", stats: [33.5, 1, 14, 13], fastMove: "POUND_FAST", chargedMove: "HYPER_BEAM", secondChargedMove: null, maxMoves: [2, 0, 3] },
    { pokemonId: "VENUSAUR_GIGANTAMAX", stats: [33.5, 1, 14, 13], fastMove: "VINE_WHIP_FAST", chargedMove: "FRENZY_PLANT", secondChargedMove: "SOLAR_BEAM", maxMoves: [2, 0, 3] },
  ]);
});

test("each Pokémon of a team has a job, wherever it stands", () => {
  for (const { role } of TEAM_ROLES) {
    const team = botTeams(RAIKOU, 40, 2, data)[role];
    const names = jobsOf(team, RAIKOU, role, data).map((job) => job?.job);
    assert.equal(new Set(names).size, 3, role);
    assert.equal(names[0], maxPick(role), "the first one is for the Max phases");
    assert.ok(names.includes(startsWith(role)), role);
    assert.deepEqual(jobsOf([team[2], team[0], team[1]], RAIKOU, role, data).map((job) => job?.job), [names[2], names[0], names[1]]);
  }
  const attackers = botTeams(RAIKOU, 40, 2, data).attack;
  const [attacker, charger] = compareValues(RAIKOU, attackers, data);
  assert.ok(attacker && charger && attacker.maxAttack.damage >= charger.maxAttack.damage);
});

test("the job says when its Max move is locked, and nothing about a Pokémon that is unknown", () => {
  const locked = member("BLISSEY", "POUND_FAST", "HYPER_BEAM", [1, 0, 0]);
  const open = { ...locked, maxMoves: [1, 1, 1] as TeamMember["maxMoves"] };
  assert.match(jobsOf([locked], RAIKOU, "heal", data)[0]!.does, /Max Spirit is not unlocked/);
  assert.doesNotMatch(jobsOf([open], RAIKOU, "heal", data)[0]!.does, /not unlocked/);
  assert.equal(jobsOf([{ ...open, pokemonId: "NOBODY" }, open], RAIKOU, "heal", data)[0], null);
});
