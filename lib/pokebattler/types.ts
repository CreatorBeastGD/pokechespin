/**
 * What goes into the Pokebattler server and what comes out, in the words of this site.
 *
 * Nothing in this folder needs an account, a key or a cookie: every address it calls is public.
 */

import type { PlayedBattle } from "./replay";

/** Who made a result. Every result that is shown says so. */
export type Engine = "pokebattler" | "pokechespin";

/** One Pokémon of a team. */
export type TeamPokemon = {
  /** The id this site uses, which is Pokebattler's own: `RAIKOU_SHADOW_FORM`, `HO_OH`, ... */
  pokemonId: string;
  /** Pokémon level, 1 to 51 in steps of 0.5. */
  level: number;
  /** The level's CP multiplier (`Calculator.getCPM(level)`). The server uses the number it is given. */
  cpMultiplier: number;
  attackIv: number;
  defenseIv: number;
  staminaIv: number;
  fastMove: string;
  chargedMove: string;
  /** The second charged move, if it has one. The server plays the better of the two. */
  secondChargedMove?: string | null;
};

/** One trainer. */
export type Team = {
  pokemon: TeamPokemon[];
  /** 0 to 5. */
  friendship: number;
};

export type AdventureEffect = "none" | "blade" | "bash" | "cannon" | "dynamic";

export type RaidInput = {
  /** Every trainer of the lobby plays this same team, as in the "number of teams" slider. */
  team: Team;
  /** Trainers in the lobby, 1 to 20. */
  trainers: number;
  boss: {
    pokemonId: string;
    /** `null`: any fast move, chosen at random for each battle. */
    fastMove: string | null;
    chargedMove: string | null;
    /** The boss's CP multiplier in this raid (attack and defense). */
    cpMultiplier: number;
  };
  /** This site's raid mode: `raid-t5`, `raid-mega`, ... */
  raidMode: string;
  /** This site's weather: `EXTREME` is no weather boost. */
  weather: string;
  dodgeCharged: boolean;
  /** Party Power, for 2 to 4 trainers in one party. */
  partyPower: boolean;
  relobbySeconds: number;
  adventureEffect: AdventureEffect;
  /** The setting "Energy Resolve Bug": the energy of a fast attack comes 0.6 s late. */
  energyResolveBug?: boolean;
  /** What a trainer alone does with this team. */
  soloStrategy?: SoloStrategy;
  /** Purified Gems in a Shadow Raid. */
  usePurifiedGems: boolean;
};

/** The numbers that both engines have, so that they can be put side by side. */
export type SimulationSummary = {
  engine: Engine;
  /** How many battles were played for these numbers. */
  battles: number;
  /** Share of the battles that were won before the timer ran out, 0 to 1. */
  winRatio: number;
  /**
   * Average time until the boss is beaten. When the team runs out of time, it is how long it would
   * have needed at the same speed.
   */
  timeToWinMs: number;
  /** The timer of this raid. */
  timeLimitMs: number;
  bossHp: number;
  /** Average damage to the boss, all trainers together, within the timer. */
  damage: number;
  /** Average damage per second of one trainer. */
  dpsPerTrainer: number;
  /** Fainted Pokémon of one trainer until the boss is beaten. */
  deaths: number;
  /** How often one trainer's whole team faints until the boss is beaten. */
  relobbies: number;
  /** From the click to the result, for all `battles`; the server's includes the way there and back. */
  calculationMs?: number;
};

export type PokemonShare = {
  /** Place in the team, from 0. */
  slot: number;
  pokemonId: string;
  damage: number;
  dps: number;
  deaths: number;
};

/** One line of the battle that is shown, in the shape of this site's attack sequence. */
export type BattleLogEntry = {
  turn: number;
  attacker: "attacker" | "defender";
  currentAttackerIndex: number;
  /** Trainer, 0 is the first. */
  trainer: number;
  move?: string;
  damage?: number;
  energy?: number;
  stackedDamage?: number;
  health?: number;
  /** `true`: the whole team fainted. `false`: one Pokémon (or the boss) fainted. */
  relobby?: boolean;
  dodge?: boolean;
};

export type RaidAnswer = SimulationSummary & {
  engine: "pokebattler";
  /** From ONE typical battle, not from the average. */
  typicalBattle: {
    timeMs: number;
    won: boolean;
    pokemon: PokemonShare[];
    log: BattleLogEntry[];
  };
  /** The typical battle as the server sent it, for the realtime player. */
  battle?: PlayedBattle;
  /** What the two engines treat differently for exactly this input, in plain words. */
  notes: string[];
};

/**
 * What one trainer alone does in a raid, in the words of the server (docs/solo-strategies.md of
 * pokebattler-fight-rust). Places are counted from 0. The server ignores a strategy with a field or
 * value it does not know, without saying so.
 */
export type SoloStrategy = {
  /** The Pokémon that do the damage. */
  mains: number[];
  /** The Catch Tanks: they come in only to take the boss's charged attack. */
  tank?: number[];
  /** Fast attacks a Catch Tank may add to reach its own charged attack; "worth": as long as it pays. */
  build?: TankStay;
  /** Charged attacks a Catch Tank uses before it leaves. */
  casts?: number;
  /** A Catch Tank may leave with its energy and attack the next time it comes in. */
  bank?: boolean;
  dodge?: "always";
  dodgeSlots?: number[];
  /** Swap out a Pokémon that will not reach another charged attack. */
  leave: boolean;
  /** Swap out a Pokémon right after its charged attack when the boss's next one would be its end. */
  leaveAfterCharged: boolean;
  /** "clean": rejoin when the last attacking Pokémon will not reach another charged attack. */
  rejoin: "clean";
};
export type TankStay = "worth" | number;
