import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { before, test } from "node:test";
import { gunzipSync } from "node:zlib";
import { PoGoAPI } from "../../PoGoAPI";

const game = JSON.parse(gunzipSync(readFileSync(new URL("../../pokebattler/parity/game-data.json.gz", import.meta.url))).toString());

before(() => {
  const saved: Record<string, string> = { usePokeboxOnRankings: "true", pokeboxId: "1" };
  globalThis.localStorage = { getItem: (key: string) => saved[key] ?? null, setItem: () => undefined } as unknown as Storage;
});

test("max rankings of a Pokebox leave out what is unknown here, and rank the rest", () => {
  const entry = { id: 1, pokemonId: "GENGAR", level: "40", individualAttack: 15, individualDefense: 15, individualStamina: 15, quickMove: "LICK_FAST", cinematicMove: "SHADOW_BALL", dynamax: true, maxPowerLevel: 1 };
  const box = PoGoAPI.convertPokeboxData([entry, { ...entry, id: 2, pokemonId: "NEWMON" }, { ...entry, id: 3, quickMove: "NEW_FAST" }, { ...entry, id: 4, dynamax: false }]);
  // The stored list has not every move of its Pokémon.
  const stored = (ids?: string[]) => (ids ?? []).filter((id) => game.moves.some((move: any) => move.moveId === id));
  const pokemonList = game.pokemon.map((pokemon: any) => ({ ...pokemon, quickMoves: stored(pokemon.quickMoves), cinematicMoves: stored(pokemon.cinematicMoves), eliteQuickMove: stored(pokemon.eliteQuickMove), eliteCinematicMove: stored(pokemon.eliteCinematicMove) }));
  const boss = pokemonList.find((pokemon: any) => pokemon.pokemonId === "MEWTWO");
  const lick = game.moves.find((move: any) => move.moveId === "LICK_FAST");
  const moves = [...game.moves, { moveId: "MAX_MADE_UP", type: lick.type, power: 250, durationMs: 3000 }];
  const ranked = PoGoAPI.GetBestAttackersDynamax(boss, pokemonList, [], "raid-t5-dmax", moves, game.types, "EXTREME", false, 1, false, 1, 1, 40, box);
  assert.deepEqual(ranked.map((one: any) => one.pokemon.pokemonId), ["GENGAR"]);
});
