/**
 * From the state of this site's pages (arrays of Pokémon, moves, stats and bonuses) to the input of
 * the Pokebattler functions, and from this site's own simulation to the numbers that are compared.
 */
import { Calculator } from "../calculations";
import { PoGoAPI } from "../PoGoAPI";
import { RAID_TIERS, UnsupportedError, isMega } from "./mapping";
import type { AdventureEffect, RaidInput, SimulationSummary, TeamPokemon } from "./types";

type PagePokemon = { pokemonId: string };
type PageMove = { moveId: string };
/** `[level, attack IV, defense IV, stamina IV]`. From a link they can be texts. */
type PageStats = (number | string)[];
/** `[weather, shadow, mega, friendship]`. From a link they can be texts. */
type PageBonus = (string | number | boolean)[];

function stored(name: string): string | null {
  return typeof localStorage === "undefined" ? null : localStorage.getItem(name);
}

function storedKeys(name: string): string[] {
  try {
    return Object.keys(JSON.parse(stored(name) || "{}"));
  } catch {
    return [];
  }
}

/** A move that was made or changed in the editor of this site has values the server does not have. */
export function checkEditedMoves(moveIds: string[]): void {
  const edited = new Set([...storedKeys("customMoveOverrides"), ...storedKeys("newMoveOverrides")]);
  // A changed "+" move is stored for level 1 and counts for all four levels.
  const editedPlus = storedKeys("customMegaMoveOverrides").map((id) => id.slice(0, -1));
  if (moveIds.some((id) => edited.has(id) || editedPlus.some((plus) => id.startsWith(plus)))) {
    throw new UnsupportedError("A move of this battle was changed in the editor.");
  }
}

export function teamFromPage(page: {
  pokemon: PagePokemon[];
  fastMoves: PageMove[];
  chargedMoves: PageMove[];
  secondChargedMoves?: (PageMove | null | undefined)[];
  stats: PageStats[];
}): TeamPokemon[] {
  return page.pokemon.map((pokemon, i) => {
    const [level, attackIv, defenseIv, staminaIv] = page.stats[i].map(Number);
    return {
      pokemonId: pokemon.pokemonId,
      level,
      cpMultiplier: Calculator.getCPM(level),
      attackIv,
      defenseIv,
      staminaIv,
      fastMove: page.fastMoves[i].moveId,
      chargedMove: page.chargedMoves[i].moveId,
      secondChargedMove: page.secondChargedMoves?.[i]?.moveId ?? null,
    };
  });
}

/** Full HP of each Pokémon, for the realtime player. */
export const fullHp = (pokemon: { stats: { baseStamina: number } }[], stats: PageStats[]): number[] =>
  pokemon.map((p, i) => Math.floor(Calculator.getEffectiveStamina(p.stats.baseStamina, Number(stats[i][3]), Number(stats[i][0]))));

export type RaidPage = {
  attacker: PagePokemon[];
  defender: PagePokemon;
  quickMove: PageMove[];
  chargedMove: PageMove[];
  secondChargedMove?: (PageMove | null | undefined)[];
  quickMoveDefender: PageMove;
  chargedMoveDefender: PageMove;
  attackerStats: PageStats[];
  defenderStats: PageStats;
  raidMode: string;
  bonusAttacker: PageBonus[];
  boost: string;
  relobbyTime: number;
  peopleCount: number;
  partyPower: boolean;
  avoidCharged: boolean;
  energyResolveBug?: boolean;
};

export function raidFromPage(page: RaidPage): RaidInput {
  if (!RAID_TIERS[page.raidMode]) {
    throw new UnsupportedError("The Pokebattler server simulates raids, not gym battles.");
  }
  const pokemon = teamFromPage({
    pokemon: page.attacker,
    fastMoves: page.quickMove,
    chargedMoves: page.chargedMove,
    secondChargedMoves: page.secondChargedMove,
    stats: page.attackerStats,
  });
  checkEditedMoves([
    ...pokemon.flatMap((p) => [p.fastMove, p.chargedMove, p.secondChargedMove ?? ""]),
    page.quickMoveDefender.moveId,
    page.chargedMoveDefender.moveId,
  ]);
  return {
    team: { pokemon, friendship: Number(page.bonusAttacker[0][3]) || 0 },
    trainers: page.peopleCount,
    boss: {
      pokemonId: page.defender.pokemonId,
      fastMove: page.quickMoveDefender.moveId,
      chargedMove: page.chargedMoveDefender.moveId,
      cpMultiplier: Calculator.getCPM(PoGoAPI.convertStats(page.defenderStats, page.raidMode, page.defender.pokemonId)[0]),
    },
    raidMode: page.raidMode,
    weather: String(page.bonusAttacker[0][0]),
    dodgeCharged: page.avoidCharged,
    partyPower: page.partyPower,
    relobbySeconds: page.relobbyTime,
    adventureEffect: page.boost as AdventureEffect,
    energyResolveBug: page.energyResolveBug === true,
    usePurifiedGems: stored("gemless") !== "true",
  };
}

/** Settings of this site that change its own calculation and that the server does not have. */
export function settingNotes(input: { friendship: number; pokemonIds: string[]; trainers: number; adventureEffect: string }): string[] {
  const notes: string[] = [];
  if (input.friendship > 0 && stored("doubleFriendshipBonus") === "true") {
    notes.push('The setting "double friendship bonus" counts only in the PokeChespin calculation.');
  }
  const blade = stored("customBladeBoostAmount");
  if ((input.adventureEffect === "blade" || input.adventureEffect === "bash") && blade && parseFloat(blade) !== 0.1) {
    notes.push("Your own Behemoth Blade / Bash boost counts only in the PokeChespin calculation.");
  }
  if (input.trainers === 1 && stored("selfMegaBoost") === "true" && input.pokemonIds.some((id) => isMega(id) || id.endsWith("_PRIMAL"))) {
    notes.push('The setting "self Mega boost" counts only in the PokeChespin calculation.');
  }
  return notes;
}

/**
 * The result of `PoGoAPI.advancedSimulationMultiTeam`, a single battle, as comparable numbers. A lost battle stops when
 * the time is over; the time to win and the faints until then are estimated from the damage, as the server does it.
 */
export function ownRaidSummary(
  result: { time: number; attackerDamage: number; attackerFaints: number; neededRelobbies: number; success: boolean },
  raidMode: string,
  trainers: number,
): SimulationSummary {
  const timeLimitMs = PoGoAPI.getRaidTime(raidMode) * 1000;
  const bossHp = RAID_TIERS[raidMode]?.hp ?? 0;
  const damage = Math.min(bossHp, result.attackerDamage);
  const whole = result.success || !damage ? 1 : bossHp / damage;
  return {
    engine: "pokechespin",
    battles: 1,
    winRatio: result.success ? 1 : 0,
    timeToWinMs: result.time * whole,
    timeLimitMs,
    bossHp,
    damage: result.success ? bossHp : damage,
    dpsPerTrainer: result.attackerDamage / (result.time / 1000) / trainers,
    deaths: result.attackerFaints * whole,
    relobbies: Math.floor(result.neededRelobbies * whole),
  };
}
