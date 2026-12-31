/**
 * Max battles (Dynamax and Gigantamax): one to four trainers with three Pokémon each, on the
 * Pokebattler server. `POST /fights` plays exactly the teams it is given. Pure functions, except
 * `simulateMax` at the end.
 */
import { answerTime, ask, readJson, sendPatiently, type AskOptions } from "./client";
import { UnsupportedError, checkPokemon, movesOf, toServerEffects, toServerMove, toServerPokemon, toServerWeather, type ServerResult } from "./mapping";
import { checkMoves } from "./moves";
import type { PlayedBattle } from "./replay";
import type { AdventureEffect, SimulationSummary, TeamPokemon } from "./types";

/** `max` is the level of Max Attack (1 to 3), Max Guard and Max Spirit (0 to 3) on this page. */
export type MaxPokemon = TeamPokemon & { max: { attack: number; guard: number; spirit: number } };

/** What this page calls DPS, Tank and Healer. */
export type MaxStrategy = "dmg" | "tank" | "heal";

export type MaxTrainer = {
  /** Three Pokémon. */
  pokemon: MaxPokemon[];
  strategy: MaxStrategy;
  /**
   * The places (0 to 2) this trainer uses in a Max phase: who attacks, who casts Max Guard, who
   * casts Max Spirit. The server plays the roles it is given and does not choose them itself.
   */
  places: { attacker: number; guard: number; healer: number };
  friendship: number;
  mushroom: boolean;
  adventureEffect: AdventureEffect;
};

export type MaxInput = {
  trainers: MaxTrainer[];
  boss: {
    pokemonId: string;
    /** The attack on everybody. */
    spreadMove: string;
    /** The attack on one trainer. */
    targetMove: string;
    /** As this page plays the boss. */
    hp: number;
    cpMultiplier: number;
    /** Only for a boss with values of the player's own. */
    custom?: { attackMultiplier: number; energyMultiplier: number };
  };
  /** This page's mode: `raid-t1-dmax`, ... */
  raidMode: string;
  weather: string;
  /** Trainers who help from outside, 0 to 15. */
  helpers: number;
  /** "Prioritise Energy generation". */
  prioritiseEnergy: boolean;
};

type Tier = { tier: string; strategy: string; seconds: number; attack: number };
const tier = (name: string, seconds: number, attack = 1): Tier => ({
  tier: `RAID_LEVEL_${name}_MAX`,
  strategy: `DYNAMAX_TIER${name}_DEFENSE_RANDOM_MC`,
  seconds,
  attack,
});

/** Mode -> what the server plays. `attack`: how much stronger the boss of that tier hits from the start. */
export const MAX_TIERS: Record<string, Tier> = {
  "raid-t1-dmax": tier("1", 480),
  "raid-t2-dmax": tier("2", 480),
  "raid-t3-dmax": tier("3", 480),
  "raid-t4-dmax": tier("4", 480),
  "raid-t5-dmax": tier("5", 400, 2),
  "raid-t6-gmax": tier("6", 600),
  // A custom boss attacks as often as one of tier 5 or 6. Its own attack multiplier replaces the tier's.
  "raid-custom-dmax": tier("5", 400, 2),
  "raid-custom-gmax": tier("6", 600),
};

const NO_CANNON = /^(ZACIAN|ZAMAZENTA)(_|$)/;

/** Max move levels as they are played. The server's `/fights` does not apply the Dynamax Cannon itself. */
export function playedMaxLevels(pokemon: MaxPokemon, effect: AdventureEffect): { attack: number; guard: number; spirit: number } {
  const { attack, guard, spirit } = pokemon.max;
  if (effect !== "cannon" || NO_CANNON.test(pokemon.pokemonId)) return { attack, guard, spirit };
  return { attack: Math.min(4, attack + 1), guard: Math.min(4, guard + 1), spirit: Math.min(4, spirit + 1) };
}

/** Role and Max moves of each place. A place that is neither attacker, guard nor healer defends. */
export function toRoles(trainer: MaxTrainer): { roles: string[]; strategies: string[] } {
  const { attacker, guard, healer } = trainer.places;
  const roles = trainer.pokemon.map(() => "ROLE_ANY");
  const strategies = trainer.pokemon.map(() => "POWER_ONLY");
  roles[attacker] = "ROLE_DPS";
  if (trainer.strategy === "tank") {
    roles[guard] = "ROLE_TANK";
    strategies[guard] = "SHIELD_UNTIL_CAPPED";
  } else if (trainer.strategy === "heal") {
    roles[healer] = "ROLE_HEALER";
    strategies[healer] = "HEAL_ONLY";
  }
  return { roles, strategies };
}

function toSeat(trainer: MaxTrainer): Record<string, unknown> {
  if (trainer.pokemon.length !== 3) throw new UnsupportedError("A trainer brings three Pokémon to a Max battle.");
  const { roles, strategies } = toRoles(trainer);
  const adventureEffects = toServerEffects(trainer.adventureEffect);
  return {
    attackers: trainer.pokemon.map((p) => {
      const max = playedMaxLevels(p, trainer.adventureEffect);
      return {
        ...toServerPokemon(p, trainer.friendship),
        dynamax: true,
        maxPowerLevel: max.attack,
        maxShieldLevel: max.guard,
        maxHealLevel: max.spirit,
      };
    }),
    strategy: "CINEMATIC_ATTACK_WHEN_POSSIBLE",
    dodgeStrategy: "DODGE_100",
    maxStrategy: "POWER_ONLY",
    attackerMaxRoles: roles,
    attackerMaxStrategies: strategies,
    ...(adventureEffects.length ? { adventureEffects } : {}),
    ...(trainer.mushroom ? { maxMushroom: true } : {}),
  };
}

/** The body of `POST /fights`. */
export function toMaxFight(input: MaxInput): Record<string, unknown> {
  const mode = MAX_TIERS[input.raidMode];
  if (!mode) throw new UnsupportedError("The Pokebattler server does not have this kind of Max battle.");
  if (input.trainers.length < 1 || input.trainers.length > 4) throw new UnsupportedError("A Max battle has 1 to 4 trainers.");
  if (input.helpers > 0) throw new UnsupportedError("The Pokebattler server has no helper bonus.");
  if (input.prioritiseEnergy) throw new UnsupportedError("The Pokebattler server has no setting to prioritise Max energy.");
  checkPokemon(input.boss.pokemonId);
  const [first, ...others] = input.trainers.map(toSeat);
  const { custom } = input.boss;
  return {
    ...first,
    ...(others.length ? { assistants: others } : {}),
    defenders: [
      {
        pokemonId: input.boss.pokemonId,
        boss: mode.tier,
        cpMultiplier: input.boss.cpMultiplier,
        individualAttack: 15,
        individualDefense: 15,
        individualStamina: 15,
        move1: toServerMove(input.boss.spreadMove),
        move2: toServerMove(input.boss.targetMove),
      },
    ],
    // The same boss on both sides: HP and CP multiplier are this page's.
    resolvedBossStats: { hasStats: true, hp: input.boss.hp, cpm: input.boss.cpMultiplier },
    ...(custom
      ? {
          maxOverrides: {
            customHp: input.boss.hp,
            customCpm: input.boss.cpMultiplier,
            customAtkMult: custom.attackMultiplier / mode.attack,
            customEnergyGainMult: custom.energyMultiplier,
            customEnergyDecimals: 2,
          },
        }
      : {}),
    defenseStrategy: mode.strategy,
    monteCarlo: mode.strategy,
    aggregation: "AVERAGE",
    // The same input gives the same answer.
    seed: "1",
    includeDetails: true,
    weatherCondition: toServerWeather(input.weather),
    partySwapStrategy: "SWAP_ROLE_BASED",
    reportBossHealthRemoved: true,
  };
}

type Row = {
  attacker?: { type?: string; index?: number; group?: number };
  defender?: { type?: string; index?: number; group?: number };
  damage?: number;
  attackMove?: string;
  currentTime?: number;
  energy?: number;
  dynamaxEnergy?: number;
  dodgePercent?: number;
  heal?: number;
  shield?: number;
  phase?: number;
};

export type ServerMaxResult = Omit<ServerResult, "combatResult"> & { lobbyBossHealthRemoved?: number; combatResult?: Row[] };

/** One line of the battle, in the shape of this page's attack sequence. */
export type MaxLogEntry = {
  turn: number;
  attacker: "attacker" | "defender" | "energy";
  member?: number;
  /** Place in the team. Not shown, used by the comparison. */
  slot?: number;
  attackerID?: { pokemonId: string };
  move?: string;
  damage?: number;
  energy?: number;
  stackedDamage?: number;
  health?: number;
  dynamax?: boolean;
  dodge?: boolean;
  shield?: boolean;
  heal?: boolean;
  maxOrb?: boolean;
  energyGain?: number;
  enraged?: boolean;
  desperate?: boolean;
  relobby?: boolean;
};

const isBoss = (c?: { type?: string }) => c?.type === "COMBATANT_DEFENDER";

/**
 * The typical battle as this page's attack sequence. `turn` is battle time: like on this page it
 * stands still in a Max phase.
 */
export function toMaxLog(input: MaxInput, result: ServerMaxResult): { log: MaxLogEntry[]; phases: number } {
  const log: MaxLogEntry[] = [];
  let [clock, phases, bossTaken] = [0, 0, 0];
  let inPhase = false;
  let cast = "";
  for (const row of result.combatResult ?? []) {
    if (row.phase && !inPhase) phases++;
    inPhase = Boolean(row.phase);
    if (!inPhase) clock = row.currentTime ?? clock;
    const fromBoss = isBoss(row.attacker);
    const who = fromBoss ? row.defender : row.attacker;
    const [member, slot] = [who?.group ?? 0, who?.index ?? 0];
    const pokemonId = input.trainers[member]?.pokemon[slot]?.pokemonId ?? "";
    const base = { turn: clock, member, slot, ...(fromBoss ? {} : { attackerID: { pokemonId } }) };
    const move = row.attackMove ?? "";
    const damage = row.damage ?? 0;
    // A heal has one row for every trainer who gets it: one line for the cast.
    const heals = move.startsWith("MAX_HEAL") ? `${phases}/${member}/${row.currentTime}` : "";
    if (move === "DYNAMAX_ENRAGE" || move === "DYNAMAX_ENRAGE_BOOST") {
      // One row for every trainer; the first says it.
      const what = move === "DYNAMAX_ENRAGE" ? { enraged: true } : { desperate: true };
      if (!log.some((e) => Object.keys(what).some((k) => k in e))) log.push({ turn: clock, attacker: "defender", ...what });
    } else if (fromBoss && move === "REVIVE") {
      // The boss has no HP left.
      log.push({ turn: clock, attacker: "defender", relobby: false });
    } else if (fromBoss) {
      if (row.dodgePercent) log.push({ ...base, attacker: "attacker", dodge: true });
      log.push({ ...base, attacker: "defender", move, damage, energy: row.energy ?? 0 });
    } else if (move === "REVIVE") {
      log.push({ ...base, attacker: "attacker", relobby: false });
    } else if (move === "DYNAMAX_ORB") {
      log.push({ ...base, attacker: "attacker", maxOrb: true });
    } else if (move.startsWith("MAX_SHIELD")) {
      log.push({ ...base, attacker: "attacker", shield: true, dynamax: true });
    } else if (heals) {
      if (heals !== cast) log.push({ ...base, attacker: "attacker", heal: true, dynamax: true });
    } else if (damage) {
      bossTaken += damage;
      log.push({ ...base, attacker: "attacker", move, damage, energy: row.energy ?? 0, stackedDamage: bossTaken, health: input.boss.hp, ...(row.phase ? { dynamax: true } : {}) });
      if (!row.phase && row.dynamaxEnergy) log.push({ turn: clock, attacker: "energy", energyGain: row.dynamaxEnergy });
    }
    cast = heals;
  }
  return { log, phases };
}

export type MaxSummary = SimulationSummary & {
  /** Max phases of the battle that is shown. */
  maxPhases: number;
};

export type MaxAnswer = MaxSummary & {
  engine: "pokebattler";
  /** From ONE typical battle, not from the average. */
  typicalBattle: { won: boolean; timeMs: number; log: MaxLogEntry[]; damage: number[][] };
  /** The typical battle as the server sent it, for the realtime player. */
  battle?: PlayedBattle;
  notes: string[];
};

/** What the time to win would be at the same speed, for a battle that was not won. */
export const projected = (timeMs: number, share: number) => (share > 0 ? timeMs / Math.min(1, share) : 0);

export function toMaxAnswer(input: MaxInput, result: ServerMaxResult): MaxAnswer {
  const { totalCombatTime = 0, numSims = 0, winRatio = 0, lobbyBossHealthRemoved } = result;
  if (!(totalCombatTime > 0) || !(numSims > 0)) throw new Error("The Pokebattler server sent an answer without a battle.");
  const { log, phases } = toMaxLog(input, result);
  const damage = input.trainers.map((t) => t.pokemon.map(() => 0));
  for (const e of log) if (e.attacker === "attacker" && e.damage) damage[e.member ?? 0][e.slot ?? 0] += e.damage;
  const shown = damage.flat().reduce((a, b) => a + b, 0);
  const share = winRatio === 1 ? 1 : (lobbyBossHealthRemoved ?? Math.min(1, shown / input.boss.hp));
  const timeToWinMs = projected(totalCombatTime, share);
  return {
    engine: "pokebattler",
    battles: numSims,
    winRatio,
    timeToWinMs,
    timeLimitMs: MAX_TIERS[input.raidMode].seconds * 1000,
    bossHp: input.boss.hp,
    damage: input.boss.hp * share,
    dpsPerTrainer: timeToWinMs ? input.boss.hp / (timeToWinMs / 1000) / input.trainers.length : 0,
    deaths: result.deaths ?? 0,
    relobbies: 0,
    maxPhases: phases,
    typicalBattle: { won: shown >= input.boss.hp, timeMs: log[log.length - 1]?.turn ?? 0, log, damage },
    notes: maxNotes(input),
  };
}

/** What differs between the engines for exactly this input. */
export function maxNotes(input: MaxInput): string[] {
  const notes = [
    "Between Max phases Pokebattler keeps a defending Pokémon in the battle. PokéChespin has the one in that charges the Max meter fastest, and brings the best defender in for each attack of the boss.",
  ];
  if (input.trainers.length > 1) {
    notes.push("A trainer without Pokémon left cheers: on Pokebattler 1 energy every half second, on PokéChespin 25 energy after each Max phase.");
  }
  if (input.raidMode === "raid-custom-dmax") notes.push("The Pokebattler server ends this battle after 400 seconds, PokéChespin after 480.");
  return notes;
}

export const maxMovesOf = (input: MaxInput) =>
  movesOf({ team: { pokemon: input.trainers.flatMap((t) => t.pokemon) }, boss: { fastMove: input.boss.spreadMove, chargedMove: input.boss.targetMove } });

/** Plays a Max battle on the server, 30 times. Throws as `simulateRaid` does. */
export async function simulateMax(input: MaxInput, options: AskOptions): Promise<MaxAnswer> {
  const request = toMaxFight(input);
  const body = JSON.stringify(request);
  return ask(`fights ${body}`, options, async (signal) => {
    const start = performance.now();
    await checkMoves(maxMovesOf(input));
    const response = await sendPatiently(
      "fights",
      { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body },
      signal,
      options.onWait,
    );
    const result = await readJson<ServerMaxResult>(response);
    const answer = toMaxAnswer(input, result);
    return { ...answer, battle: { request, result }, calculationMs: answerTime("fights", start) };
  });
}
