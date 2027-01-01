"use client";

/** Pokémon, moves, types, names and pictures, as the calculator loads them. */
import { useEffect, useState } from "react";
import { PoGoAPI } from "../../../lib/PoGoAPI";

export type GameData = { pokemon: any[]; moves: any[]; types: any[]; names: any; images: any };

let loading: Promise<GameData> | null = null;

function load(): Promise<GameData> {
  loading ??= Promise.all([
    PoGoAPI.getAllPokemonPB(),
    PoGoAPI.getAllMovesPB(),
    PoGoAPI.getTypes(),
    PoGoAPI.getAllEnglishNamesPB(),
    PoGoAPI.getAllPokemonImagesPB(),
  ]).then(([pokemon, moves, types, names, images]) => ({ pokemon, moves, types, names, images }));
  // A failed try must not stay.
  loading.catch(() => (loading = null));
  return loading;
}

export function useGameData(): { data: GameData | null; failed: boolean; again: () => void } {
  const [data, setData] = useState<GameData | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let closed = false;
    setFailed(false);
    load().then((d) => !closed && setData(d), () => !closed && setFailed(true));
    return () => {
      closed = true;
    };
  }, [tries]);
  return { data, failed, again: () => setTries(tries + 1) };
}

// Everybody in a room plays with the same values, so moves that were changed in the editor do not count here.
export const pokemonOf = (data: GameData, id: string): any => (id ? PoGoAPI.getPokemonPBByID(id, data.pokemon, true)[0] ?? null : null);
export const moveOf = (data: GameData, id: string): any => (id ? PoGoAPI.getMovePBByID(id, data.moves, true) : null) ?? { moveId: id };
export const pokemonName = (data: GameData, id: string): string => PoGoAPI.getPokemonNamePB(id, data.names) ?? id;

/** The names that players know. The number at the end of a Max move is its level. */
export function moveName(id: string): string {
  if (/^MAX_(SHIELD|GUARD)/.test(id)) return "Max Guard";
  if (/^MAX_(HEAL|SPIRIT)/.test(id)) return "Max Spirit";
  return PoGoAPI.formatMoveName(id.replace(/^(G?MAX_.*?)\d$/, "$1")).replace(/^Gmax /, "G-Max ");
}

const unique = (moves: (string | undefined)[][]) => [...new Set(moves.flat().filter((m): m is string => Boolean(m)))];
const NOT_USED = ["RETURN", "FRUSTRATION"];

export const fastMovesOf = (pokemon: any): string[] => unique([pokemon?.quickMoves ?? [], pokemon?.eliteQuickMove ?? []]);
export const chargedMovesOf = (pokemon: any): string[] => unique([pokemon?.cinematicMoves ?? [], pokemon?.eliteCinematicMove ?? []]).filter((m) => !NOT_USED.includes(m));

/** The forms that the calculator leaves out of its list for Max battles, Megas and shadows. */
const LEFT_OUT = /_MEGA(_|$)|_PRIMAL$|_SHADOW_FORM$|_S_FORM$|^(ZACIAN|ZAMAZENTA)(_CROWNED_\w+)?_GIGANTAMAX$|^URSHIFU_GIGANTAMAX$/;

/** Pokémon whose name contains the text, those that begin with it first. */
export function search(data: GameData, text: string, most = 8): { id: string; name: string }[] {
  const wanted = text.trim().toLowerCase();
  if (!wanted) return [];
  const found = new Map<string, { id: string; name: string; starts: boolean }>();
  for (const { pokemonId: id } of data.pokemon) {
    if (found.has(id) || LEFT_OUT.test(id) || !data.names?.pokemon?.[id]) continue;
    const name = pokemonName(data, id);
    const at = name.toLowerCase().indexOf(wanted);
    if (at >= 0) found.set(id, { id, name, starts: at === 0 });
  }
  return [...found.values()].sort((a, b) => Number(b.starts) - Number(a.starts) || a.name.length - b.name.length || a.name.localeCompare(b.name)).slice(0, most);
}
