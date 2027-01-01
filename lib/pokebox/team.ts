/** Puts Pokémon of a Pokebox into the slots of a page, into its address and into a team for the battle engine. */
import type { TeamMember } from "../multiplayer/types";
import type { BoxPokemon, SlotPokemon } from "./pokemon";

/** `null` while a move is still to be chosen. */
export const teamMember = (pick: SlotPokemon): TeamMember | null =>
  pick.fastMove && pick.chargedMove
    ? {
        pokemonId: pick.pokemon.pokemonId, stats: pick.stats, fastMove: pick.fastMove.moveId, chargedMove: pick.chargedMove.moveId,
        secondChargedMove: pick.secondChargedMove?.moveId ?? null, maxMoves: pick.maxMoves,
      }
    : null;

/** The Pokémon of a box that can play a Max battle now. `slotOf` is `fit` for this box. */
export function readyForMax(box: BoxPokemon[], slotOf: (pokemon: BoxPokemon) => SlotPokemon | null): { pick: SlotPokemon; member: TeamMember }[] {
  return box.filter((one) => (one.dynamax || one.gigantamax) && !one.unavailable).flatMap((one) => {
    const pick = slotOf(one);
    const member = pick && teamMember(pick);
    return member ? [{ pick, member }] : [];
  });
}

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
