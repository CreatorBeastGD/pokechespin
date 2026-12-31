import assert from "node:assert/strict";
import { before, test } from "node:test";
import { arrange, fit, formFor, matches, readPokemon, readPokemonList, type BoxPokemon } from "../pokemon";
import { fillSlots, writeSlot } from "../team";

before(() => {
  // The site keeps a visitor's own moves here; this visitor has none.
  globalThis.localStorage = { getItem: () => null, setItem: () => undefined, removeItem: () => undefined } as unknown as Storage;
});

const species = (pokemonId: string, quickMoves: string[], cinematicMoves: string[], more = {}) => ({ pokemonId, stats: {}, quickMoves, cinematicMoves, pokedex: { pokemonId }, ...more });
const DATA = {
  pokemonList: [
    species("MACHAMP", ["COUNTER_FAST"], ["DYNAMIC_PUNCH", "ROCK_SLIDE"], { eliteQuickMove: ["KARATE_CHOP_FAST"], eliteCinematicMove: ["PAYBACK"] }),
    species("MACHAMP_SHADOW_FORM", ["COUNTER_FAST"], ["DYNAMIC_PUNCH", "ROCK_SLIDE"]),
    species("MACHAMP_GIGANTAMAX", ["COUNTER_FAST"], ["DYNAMIC_PUNCH"]),
    species("STARMIE", ["WATER_GUN_FAST"], ["SURF", "PSYCHIC"], { eliteCinematicMove: ["HYDRO_PUMP"] }),
    species("STARMIE_MEGA", ["WATER_GUN_FAST"], ["SURF"]),
    species("KYOGRE", ["WATERFALL_FAST"], ["SURF"]),
    species("KYOGRE_PRIMAL", ["WATERFALL_FAST"], ["SURF"]),
  ],
  allMoves: ["COUNTER_FAST", "KARATE_CHOP_FAST", "DYNAMIC_PUNCH", "ROCK_SLIDE", "PAYBACK", "WATER_GUN_FAST", "SURF", "PSYCHIC", "HYDRO_PUMP", "WATERFALL_FAST"].map((moveId) => ({ moveId, type: "POKEMON_TYPE_NORMAL" })),
};
const known = (id: string) => DATA.pokemonList.some((pokemon) => pokemon.pokemonId === id);

/** As the server writes it: the level is text, what is missing is left out. */
const ENTRY = {
  id: 11, pokemon: "MACHAMP", pokemonId: "MACHAMP", name: "Biceps", cp: 3455, level: "50",
  individualAttack: 15, individualDefense: 14, individualStamina: 13, quickMove: "COUNTER_FAST",
  cinematicMove: "DYNAMIC_PUNCH", cinematicMove2: "ROCK_SLIDE", shiny: false, dynamax: true, gigantamax: false,
  maxPowerLevel: 3, maxShieldLevel: 2, maxHealLevel: 1, megaLevel: 0, bestBuddy: false, unavailable: false,
};
const box = (change = {}) => readPokemon({ ...ENTRY, ...change }, 0) as BoxPokemon;
const STARMIE = { pokemon: "STARMIE", pokemonId: "STARMIE", quickMove: "WATER_GUN_FAST", cinematicMove: "SURF", cinematicMove2: undefined, highestMegaForm: "STARMIE_MEGA", megaLevel: 3 };

test("level, IVs, both charged moves and max move levels arrive", () => {
  const { slot, unknownMoves } = fit(box(), "max", DATA);
  assert.deepEqual(slot?.stats, [50, 15, 14, 13]);
  assert.deepEqual([slot?.fastMove.moveId, slot?.chargedMove.moveId, slot?.secondChargedMove.moveId], ["COUNTER_FAST", "DYNAMIC_PUNCH", "ROCK_SLIDE"]);
  assert.deepEqual(slot?.maxMoves, [3, 2, 1]);
  assert.equal(slot?.shadow, false);
  assert.deepEqual(unknownMoves, []);
});

test("a Shadow Pokémon is one, a purified one is the plain species", () => {
  assert.equal(fit(box({ pokemonId: "MACHAMP_SHADOW_FORM" }), "raid", DATA).slot?.shadow, true);
  const purified = fit(box({ pokemonId: undefined, pokemon: "MACHAMP_PURIFIED_FORM", shadow: true }), "raid", DATA).slot;
  assert.equal(purified?.pokemon.pokemonId, "MACHAMP");
  assert.equal(purified?.shadow, false);
});

test("a Best Buddy fights one level higher, never above 51", () => {
  assert.deepEqual(["40.5", "50", "51"].map((level) => box({ level, bestBuddy: true }).level), [41.5, 51, 51]);
  assert.equal(box({ level: "40.5" }).level, 40.5);
});

test("a Mega Evolution is used in a raid, not in a Max Battle", () => {
  assert.equal(formFor(box(STARMIE), "raid", known), "STARMIE_MEGA");
  assert.equal(formFor(box(STARMIE), "max", known), "STARMIE");
  assert.equal(formFor(box({ ...STARMIE, highestMegaForm: "STARMIE_MEGA_Q" }), "raid", known), "STARMIE");
  const kyogre = fit(box({ pokemonId: "KYOGRE", quickMove: "WATERFALL_FAST", cinematicMove: "SURF", highestMegaForm: "KYOGRE_PRIMAL" }), "raid", DATA).slot;
  assert.equal(kyogre?.pokemon.pokemonId, "KYOGRE_PRIMAL");
});

test("the mega level is that of the form, and part of the name of its + move", () => {
  const slot = fit(box({ ...STARMIE, cinematicMove: "PSYCHIC", cinematicMove2: "LIQUIDATION_PLUS", megaLevels: { STARMIE_MEGA: 4 } }), "raid", DATA).slot;
  assert.equal(slot?.megaLevel, 4);
  assert.equal(slot?.chargedMove.moveId, "PSYCHIC"); // learnt by the species, not listed for the Mega
  assert.equal(slot?.secondChargedMove.moveId, "LIQUIDATION_PLUS_4");
});

test("without its Mega Evolution a + move is not known, and the other charged move takes its place", () => {
  const { slot, unknownMoves } = fit(box({ ...STARMIE, cinematicMove: "LIQUIDATION_PLUS", cinematicMove2: "SURF" }), "max", DATA);
  assert.equal(slot?.chargedMove.moveId, "SURF");
  assert.equal(slot?.secondChargedMove, null);
  assert.deepEqual(unknownMoves, ["LIQUIDATION_PLUS"]);
});

test("a Gigantamax Pokémon has its own form in a Max Battle only", () => {
  assert.equal(formFor(box({ gigantamax: true }), "max", known), "MACHAMP_GIGANTAMAX");
  assert.equal(formFor(box({ gigantamax: true }), "raid", known), "MACHAMP");
  assert.equal(formFor(box({ gigantamax: true, pokemonId: "KYOGRE" }), "max", known), "KYOGRE");
  assert.equal(formFor(box({ gigantamax: true, pokemonId: "MACHAMP_GIGANTAMAX" }), "max", known), "MACHAMP_GIGANTAMAX");
});

test("legacy moves are known", () => {
  const slot = fit(box({ quickMove: "KARATE_CHOP_FAST", cinematicMove: "PAYBACK" }), "raid", DATA).slot;
  assert.deepEqual([slot?.fastMove.moveId, slot?.chargedMove.moveId], ["KARATE_CHOP_FAST", "PAYBACK"]);
});

test("an unknown species or move is named and the rest goes on", () => {
  assert.deepEqual(fit(box({ pokemonId: "NEWMON" }), "raid", DATA), { slot: null, unknownMoves: [] });
  const { slot, unknownMoves } = fit(box({ quickMove: "NEW_FAST", cinematicMove: "NEW_BEAM", cinematicMove2: null }), "raid", DATA);
  assert.deepEqual([slot?.fastMove, slot?.chargedMove, slot?.secondChargedMove], [null, null, null]);
  assert.deepEqual(unknownMoves, ["NEW_FAST", "NEW_BEAM"]);
  const listed = fit(box({ cinematicMove: "SLUDGE_BOMB" }), "raid", { ...DATA, pokemonList: [species("MACHAMP", ["COUNTER_FAST"], ["SLUDGE_BOMB", "ROCK_SLIDE"])] });
  assert.equal(listed.slot?.chargedMove.moveId, "ROCK_SLIDE"); // learnt, but without data
  assert.deepEqual(listed.unknownMoves, ["SLUDGE_BOMB"]);
});

test("entries that cannot be read are left out, odd numbers are kept in their range", () => {
  assert.deepEqual(readPokemonList([null, 3, {}, { pokemonId: "MACHAMP" }, { ...ENTRY, level: "x" }, ENTRY]).map((one) => one.key), ["11"]);
  const odd = box({ individualAttack: 99, individualDefense: -1, individualStamina: undefined, maxPowerLevel: 0, maxShieldLevel: 9, maxHealLevel: undefined, megaLevel: 9 });
  assert.deepEqual([odd.ivs, odd.maxMoves, odd.megaLevel], [[15, 0, 0], [1, 3, 0], 0]);
});

test("nothing else of the entry is kept", () => {
  assert.ok(!Object.keys(box({ importedId: "secret", verifiedCp: 1 })).some((key) => /imported|verified|user/i.test(key)));
});

test("strongest first; unavailable and unknown last; Dynamax first in a Max Battle", () => {
  const list = [box({ id: "weak", cp: 10 }), box({ id: "new", cp: 9000, pokemonId: "NEWMON" }), box({ id: "gym", cp: 5000, unavailable: true }), box({ id: "plain", cp: 4000, dynamax: false })];
  assert.deepEqual(arrange(list, "raid", known).map((one) => one.key), ["plain", "weak", "gym", "new"]);
  assert.deepEqual(arrange(list, "max", known).map((one) => one.key), ["weak", "plain", "gym", "new"]);
});

test("search by nickname or species, words in any order, without accents", () => {
  assert.ok(matches("machamp shadow", "Biceps", "Shadow Machamp"));
  assert.ok(matches("BICE", "Biceps", "Machamp"));
  assert.ok(matches("flabebe", "", "Flabébé"));
  assert.ok(matches("", "", "Machamp"));
  assert.ok(!matches("machoke", "Biceps", "Machamp"));
});

test("a team grows when the picks need more room, and the other slots stay", () => {
  const picks = [box(), box({ level: "20" })].map((one) => fit(one, "raid", DATA).slot!);
  assert.deepEqual(fillSlots(["a"], picks, 1, (pick) => String(pick.stats[0]), "-"), ["50", "20"]);
  assert.deepEqual(fillSlots(["a", "b", "c", "d"], picks, 2, (pick) => String(pick.stats[0]), "-"), ["a", "50", "20", "d"]);
  assert.deepEqual(fillSlots(["a"], picks.slice(0, 1), 3, () => "x", "-"), ["a", "-", "x"]);
});

test("the address names the Pokémon as the page reads it, and drops moves of the one before", () => {
  const params = new URLSearchParams("attacker2=OLD&attacker_cinematic_attack2_2=OLD&weather=FOG");
  writeSlot(params, "2", fit(box({ cinematicMove2: undefined }), "raid", DATA).slot!);
  assert.equal(params.toString(), "attacker2=MACHAMP&weather=FOG&attacker_stats2=50%2C15%2C14%2C13&attacker_fast_attack2=COUNTER_FAST&attacker_cinematic_attack2=DYNAMIC_PUNCH");
});
