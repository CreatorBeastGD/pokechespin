/** Puts Pokémon of a Pokebox into the slots of a page and into its address. */
import type { SlotPokemon } from "./pokemon";

/**
 * `values`, one per slot, with the slots from `first` (counted from 1) replaced by `picks` and the
 * list made longer when they need more room.
 */
export function fillSlots<T>(values: T[], picks: SlotPokemon[], first: number, value: (pick: SlotPokemon) => T, empty: T): T[] {
  const size = Math.max(values.length, first - 1 + picks.length);
  return Array.from({ length: size }, (_, index) => {
    const pick = picks[index - (first - 1)];
    return pick ? value(pick) : index < values.length ? values[index] : empty;
  });
}

function write(params: URLSearchParams, key: string, value: string | null | undefined) {
  if (value) params.set(key, value);
  else params.delete(key);
}

/** `slot` is "3" in a raid, "13" for the third Pokémon of the first member of a Max Battle. */
export function writeSlot(params: URLSearchParams, slot: string, pick: SlotPokemon): void {
  write(params, `attacker${slot}`, pick.pokemon.pokemonId);
  write(params, `attacker_stats${slot}`, pick.stats.join(","));
  write(params, `attacker_fast_attack${slot}`, pick.fastMove?.moveId);
  write(params, `attacker_cinematic_attack${slot}`, pick.chargedMove?.moveId);
  write(params, `attacker_cinematic_attack${slot}_2`, pick.secondChargedMove?.moveId);
}
