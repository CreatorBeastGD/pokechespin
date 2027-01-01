/**
 * From a Pokebox entry to what a slot of this calculator holds. A species or a move this calculator
 * does not know is named, never guessed, and never stops the rest of the box.
 */
import { PoGoAPI } from "../PoGoAPI";

/** One Pokémon of a Pokebox. Nothing else of the profile is kept. */
export type BoxPokemon = {
  key: string;
  nickname: string;
  species: string;
  cp: number;
  /** As a battle uses it: a Best Buddy is one level higher, at most 51. */
  level: number;
  ivs: [attack: number, defense: number, stamina: number];
  fastMove: string;
  chargedMoves: string[];
  /** The form it can Mega Evolve into with the highest level, or `null`. */
  megaForm: string | null;
  megaLevel: number;
  dynamax: boolean;
  gigantamax: boolean;
  /** Max Attack, Max Guard, Max Spirit. */
  maxMoves: [attack: number, guard: number, spirit: number];
  shiny: boolean;
  bestBuddy: boolean;
  unavailable: boolean;
};

export type BattleKind = "raid" | "max";

export type GameData = { pokemonList: any[]; allMoves: any[] };

/** What a slot is filled with. A move that is `null` has to be chosen by hand. */
export type SlotPokemon = {
  pokemon: any;
  shadow: boolean;
  /** Level, attack, defense, stamina. */
  stats: [number, number, number, number];
  fastMove: any | null;
  chargedMove: any | null;
  secondChargedMove: any | null;
  megaLevel: number;
  maxMoves: [number, number, number];
};

export type Fit = { slot: SlotPokemon | null; unknownMoves: string[] };

const between = (value: unknown, lowest: number, highest: number) => Math.min(Math.max(Math.trunc(Number(value) || 0), lowest), highest);
const text = (value: unknown) => (typeof value === "string" ? value : "");

/** One entry of the server's answer; `null` when it has no species or no level. */
export function readPokemon(entry: any, index: number): BoxPokemon | null {
  const species = text(entry?.pokemonId || entry?.pokemon).replace(/_PURIFIED_FORM$/, "");
  const level = Number(entry?.level);
  if (!species || !(level >= 1)) return null;
  const megaForm = text(entry.highestMegaForm) || null;
  const bestBuddy = entry.bestBuddy === true;
  return {
    key: String(entry.id ?? `entry-${index}`),
    nickname: text(entry.name).trim(),
    species,
    cp: between(entry.cp, 0, 99999),
    level: bestBuddy ? Math.max(level, Math.min(level + 1, 51)) : level,
    ivs: [between(entry.individualAttack, 0, 15), between(entry.individualDefense, 0, 15), between(entry.individualStamina, 0, 15)],
    fastMove: text(entry.quickMove),
    chargedMoves: [text(entry.cinematicMove), text(entry.cinematicMove2)].filter(Boolean),
    megaForm,
    megaLevel: megaForm ? between(entry.megaLevels?.[megaForm] ?? entry.megaLevel, 1, 4) : 0,
    dynamax: entry.dynamax === true,
    gigantamax: entry.gigantamax === true || species.includes("_GIGANTAMAX"),
    maxMoves: [between(entry.maxPowerLevel, 1, 3), between(entry.maxShieldLevel, 0, 3), between(entry.maxHealLevel, 0, 3)],
    shiny: entry.shiny === true,
    bestBuddy,
    unavailable: entry.unavailable === true,
  };
}

/** The whole answer without the entries that cannot be read. */
export function readPokemonList(entries: unknown[]): BoxPokemon[] {
  return entries.map(readPokemon).filter((pokemon): pokemon is BoxPokemon => pokemon !== null);
}

/**
 * Strongest first. In a Max Battle the ones that can Dynamax come before the others; what cannot be
 * used now, or is unknown here, comes last.
 */
export function arrange(box: BoxPokemon[], kind: BattleKind, known: (id: string) => boolean): BoxPokemon[] {
  const place = (one: BoxPokemon) => {
    if (!known(formFor(one, kind, known))) return 3;
    if (one.unavailable) return 2;
    return kind === "max" && !one.dynamax && !one.gigantamax ? 1 : 0;
  };
  return box.map((one) => ({ one, place: place(one) })).sort((a, b) => a.place - b.place || b.one.cp - a.one.cp).map(({ one }) => one);
}

/**
 * The form that fights. In a raid that is the Mega Evolution when it has one; there is none in a
 * Max Battle, where a Gigantamax Pokémon has a form of its own.
 */
export function formFor(pokemon: BoxPokemon, kind: BattleKind, known: (id: string) => boolean): string {
  if (kind === "raid") return pokemon.megaForm && known(pokemon.megaForm) ? pokemon.megaForm : pokemon.species;
  if (!pokemon.gigantamax || pokemon.species.includes("_GIGANTAMAX")) return pokemon.species;
  return [`${pokemon.species}_GIGANTAMAX`, pokemon.species.replace(/_FORM$/, "_GIGANTAMAX")].find(known) ?? pokemon.species;
}

function learns(pokemon: any, kind: "fast" | "charged"): string[] {
  const lists = kind === "fast" ? [pokemon?.quickMoves, pokemon?.eliteQuickMove] : [pokemon?.cinematicMoves, pokemon?.eliteCinematicMove];
  return lists.flatMap((list) => list ?? []);
}

/** Puts a Pokémon of the box into the terms of this calculator. `slot` is `null` for an unknown species. */
export function fit(box: BoxPokemon, kind: BattleKind, { pokemonList, allMoves }: GameData): Fit {
  const find = (id: string) => PoGoAPI.getPokemonPBByID(id, pokemonList)[0];
  const pokemon = find(formFor(box, kind, (id) => Boolean(find(id))));
  if (!pokemon) return { slot: null, unknownMoves: [] };

  const id: string = pokemon.pokemonId;
  const base = find(box.species);
  const evolved = PoGoAPI.IsMega(id) || PoGoAPI.IsPrimal(id);
  const megaLevel = evolved ? Math.max(box.megaLevel, 1) : 1;
  const megaMove = evolved ? (PoGoAPI.HasMegaChargedMove(id, megaLevel) as string | null) : null;
  const megaMoveName = megaMove?.replace(/_\d$/, "");

  const move = (name: string, list: "fast" | "charged"): any | null => {
    // A "+" move is stored without its level; this calculator writes the level into its name.
    if (megaMove && list === "charged" && name.replace(/_\d$/, "") === megaMoveName) {
      return { ...PoGoAPI.getMovePBByID(megaMove, allMoves), moveId: megaMove };
    }
    const learnt = learns(pokemon, list).includes(name) || learns(base, list).includes(name);
    const found = learnt ? PoGoAPI.getMovePBByID(name, allMoves) : null;
    return found?.moveId ? found : null; // an unknown move comes back without a name
  };

  const fastMove = box.fastMove ? move(box.fastMove, "fast") : null;
  const charged = box.chargedMoves.map((name) => ({ name, move: move(name, "charged") }));
  const [chargedMove = null, secondChargedMove = null] = charged.map((one) => one.move).filter(Boolean);
  const unknownMoves = charged.filter((one) => !one.move).map((one) => one.name);
  if (box.fastMove && !fastMove) unknownMoves.unshift(box.fastMove);

  return {
    slot: {
      pokemon,
      shadow: PoGoAPI.IsShadow(id) === true,
      stats: [Math.min(box.level, PoGoAPI.IsMega(id) ? 55 : 51), ...box.ivs],
      fastMove,
      chargedMove,
      secondChargedMove,
      megaLevel,
      maxMoves: box.maxMoves,
    },
    unknownMoves,
  };
}

const plain = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replaceAll("_", " ").toLowerCase();

/** Every word that was typed is in the nickname or in the name of the species. */
export function matches(search: string, ...names: string[]): boolean {
  const all = plain(names.join(" "));
  return plain(search).split(/\s+/).every((word) => all.includes(word));
}
