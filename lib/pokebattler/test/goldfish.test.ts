import assert from "node:assert/strict";
import { test } from "node:test";
import { PoGoAPI } from "../../PoGoAPI";
import { withDrawings } from "../../goldfish";

const picture = (id: string) => ({ base: `${id}.png`, shiny: `${id}_shiny.png` });
const pictures = { MEWTWO: picture("MEWTWO"), MEWTWO_SHADOW_FORM: picture("MEWTWO"), TORNADUS: picture("TORNADUS"), TORNADUS_SHADOW_FORM: picture("TORNADUS"), PIDGEY: picture("PIDGEY") };
const drawings = { MEWTWO: { base: "MEWTWO.png", goldfish: true }, TORNADUS_SHADOW_FORM: { base: "TORNADUS_SHADOW_FORM.png", goldfish: true }, PIDGEY: { base: "pokemon_icon_016_00.png" } };
const list = withDrawings(pictures, drawings);
const DRAWN = "https://static.pokebattler.com/CaptGoldfish/art/256/";

test("a drawing where there is one, the usual picture elsewhere", () => {
  assert.equal(PoGoAPI.getPokemonImageByID("MEWTWO", list), `${DRAWN}MEWTWO.png`);
  assert.match(PoGoAPI.getPokemonImageByID("PIDGEY", list), /assets.pokemon.256.PIDGEY/);
  assert.match(PoGoAPI.getPokemonImageByID("TORNADUS", list), /assets.pokemon.256.TORNADUS/);
});

test("a Shadow Pokémon has its own drawing, or that of the usual one", () => {
  assert.equal(PoGoAPI.getPokemonImageByID("TORNADUS_SHADOW_FORM", list), `${DRAWN}TORNADUS_SHADOW_FORM.png`);
  assert.equal(PoGoAPI.getPokemonImageByID("MEWTWO_SHADOW_FORM", list), `${DRAWN}MEWTWO.png`);
});

test("shiny stays shiny", () => {
  assert.match(PoGoAPI.getPokemonImageByID("MEWTWO", list, true), /MEWTWO_shiny/);
});
