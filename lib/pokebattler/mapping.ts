/**
 * Names and numbers of this site to those of the Pokebattler server and back. Pure functions: no
 * network, no browser storage.
 */
import type {
  AdventureEffect,
  BattleLogEntry,
  PokemonShare,
  RaidAnswer,
  RaidInput,
  TeamPokemon,
} from "./types";

/**
 * The server cannot answer this question. `message` is written for the player. The caller uses the
 * site's own calculation instead.
 */
export class UnsupportedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnsupportedError";
  }
}

/** raid mode -> [server tier, boss HP, timer in seconds]. HP and timer are what the server plays. */
export const RAID_TIERS: Record<string, { tier: string; hp: number; seconds: number }> = {
  "raid-t1": { tier: "RAID_LEVEL_1", hp: 600, seconds: 180 },
  "raid-t3": { tier: "RAID_LEVEL_3", hp: 3600, seconds: 180 },
  "raid-t4": { tier: "RAID_LEVEL_4", hp: 9000, seconds: 180 },
  "raid-t5": { tier: "RAID_LEVEL_5", hp: 15000, seconds: 300 },
  "raid-mega": { tier: "RAID_LEVEL_MEGA", hp: 9000, seconds: 300 },
  "raid-mega-leg": { tier: "RAID_LEVEL_MEGA_5", hp: 22500, seconds: 300 },
  "raid-primal": { tier: "RAID_LEVEL_MEGA_5", hp: 22500, seconds: 300 },
  "raid-t7-supermega": { tier: "RAID_LEVEL_5_MEGA_ENHANCED", hp: 25000, seconds: 300 },
  "raid-elite": { tier: "RAID_LEVEL_ELITE", hp: 20000, seconds: 300 },
  "raid-t1-shadow": { tier: "RAID_LEVEL_1_SHADOW", hp: 600, seconds: 180 },
  "raid-t3-shadow": { tier: "RAID_LEVEL_3_SHADOW", hp: 4000, seconds: 180 },
  "raid-t5-shadow": { tier: "RAID_LEVEL_5_SHADOW", hp: 15000, seconds: 300 },
};

const WEATHER: Record<string, string> = {
  EXTREME: "NO_WEATHER",
  SUNNY: "CLEAR",
  RAINY: "RAINY",
  FOG: "FOG",
  PARTLY_CLOUDY: "PARTLY_CLOUDY",
  CLOUDY: "OVERCAST",
  WINDY: "WINDY",
  SNOW: "SNOW",
};

export function toServerWeather(weather: string): string {
  const name = WEATHER[weather];
  if (!name) throw new UnsupportedError(`The Pokebattler server does not know the weather "${weather}".`);
  return name;
}

/** 0 to 5; anything missing is no friendship. */
export function toServerFriendship(level: number): string {
  const whole = Math.trunc(Number(level));
  return `FRIENDSHIP_LEVEL_${whole >= 1 && whole <= 5 ? whole : 0}`;
}

/** This site writes a "+" move's level at its end, also for level 1: `SURF_PLUS_1`. */
export function toServerMove(moveId: string): string {
  return moveId.endsWith("_PLUS_1") ? moveId.slice(0, -2) : moveId;
}

/** Party Power: trainers in one party. The server's 1 is "no party". */
export function partySize(partyPower: boolean, trainers: number): number {
  return partyPower && trainers > 1 ? Math.min(trainers, 4) : 1;
}

/**
 * This site counts the relobby from the moment the last Pokémon faints. The server adds this time to
 * the second that every fainted Pokémon costs, and 0 would mean "no relobby".
 */
export function toServerRejoin(relobbySeconds: number): number {
  return Math.max(1, Math.round(relobbySeconds * 1000) - 1000);
}

/** Adventure effects that belong to a trainer. `dynamic` does not exist on the server. */
export function toServerEffects(effect: AdventureEffect): string[] {
  switch (effect) {
    case "blade":
      return ["BEHEMOTH_BLADE"];
    case "bash":
      return ["BEHEMOTH_BASH"];
    case "cannon":
      return ["DYNAMAX_CANNON"];
    case "dynamic":
      throw new UnsupportedError("The Pokebattler server has no Dynamic Punch+ adventure effect.");
    default:
      return [];
  }
}

export function isMega(pokemonId: string): boolean {
  return /_MEGA(_|$)/.test(pokemonId);
}

/** Primal Reversion and Mega Rayquaza help the whole lobby for the whole battle, also from the bench. */
const BOOST_FROM_THE_BENCH = ["GROUDON_PRIMAL", "KYOGRE_PRIMAL", "RAYQUAZA_MEGA"];

/** Ids that this site adds itself; the server would answer 500. */
const ONLY_ON_THIS_SITE = ["BAXCALIBUR_SHADOW_FORM", "BAXCALIBUR_3_PERCENT_MEGA"];

export function checkPokemon(pokemonId: string): void {
  if (ONLY_ON_THIS_SITE.includes(pokemonId)) {
    throw new UnsupportedError("This Pokémon exists only in PokeChespin's own data.");
  }
}

function clampIv(iv: number): number {
  return Math.min(15, Math.max(0, Math.round(Number(iv) || 0)));
}

export function toServerPokemon(pokemon: TeamPokemon, friendship: number): Record<string, unknown> {
  checkPokemon(pokemon.pokemonId);
  if (!(pokemon.cpMultiplier > 0)) {
    throw new UnsupportedError(`Level ${pokemon.level} is not a level of the game.`);
  }
  return {
    pokemonId: pokemon.pokemonId,
    level: String(pokemon.level),
    cpMultiplier: pokemon.cpMultiplier,
    individualAttack: clampIv(pokemon.attackIv),
    individualDefense: clampIv(pokemon.defenseIv),
    individualStamina: clampIv(pokemon.staminaIv),
    move1: toServerMove(pokemon.fastMove),
    move2: toServerMove(pokemon.chargedMove),
    ...(pokemon.secondChargedMove ? { move3: toServerMove(pokemon.secondChargedMove) } : {}),
    // The server reads each Pokémon's own friendship, not the battle's.
    friendLevel: toServerFriendship(friendship),
  };
}

/** Every move of the input, in the server's names, to check that the server knows them. */
export function movesOf(input: { team: { pokemon: TeamPokemon[] }; boss: { fastMove: string | null; chargedMove: string | null } }): string[] {
  const moves = input.team.pokemon.flatMap((p) => [p.fastMove, p.chargedMove, p.secondChargedMove]);
  return [...moves, input.boss.fastMove, input.boss.chargedMove]
    .filter((move): move is string => Boolean(move))
    .map(toServerMove);
}

/**
 * The places of the page in the order of the server. In a Super Mega Raid the server itself puts the
 * Megas of a team last. A Catch Tank has to be the last Pokémon of the request.
 */
export function serverOrder(input: RaidInput): number[] {
  const last = input.team.pokemon.map((p, i) => (input.raidMode === "raid-t7-supermega" ? isMega(p.pokemonId) : i === input.catchTank));
  return [...last.keys()].sort((a, b) => Number(last[a]) - Number(last[b]) || a - b);
}

/** The body of `POST /fights`. */
export function toRaidFight(input: RaidInput): Record<string, unknown> {
  const raid = RAID_TIERS[input.raidMode];
  if (!raid) throw new UnsupportedError("The Pokebattler server simulates raids, not gym battles.");
  if (input.team.pokemon.length < 1 || input.team.pokemon.length > 6) {
    throw new UnsupportedError("A raid team has 1 to 6 Pokémon.");
  }
  checkPokemon(input.boss.pokemonId);

  const trainers = Math.min(20, Math.max(1, Math.round(input.trainers)));
  if (input.catchTank !== undefined && (input.team.pokemon.length < 2 || input.raidMode === "raid-t7-supermega")) {
    throw new UnsupportedError("The Pokebattler server plays a Catch Tank only beside another Pokémon, and not in a Super Mega Raid.");
  }
  const places = input.catchTank === undefined ? [...input.team.pokemon.keys()] : serverOrder(input);
  const attackers = places.map((place) => toServerPokemon(input.team.pokemon[place], input.team.friendship));
  // The server plays the energy bug of 0.5 s fast attacks (one more fast attack before each charged one)
  // in its usual strategy; "legacy" is the same strategy without it. Dodging is always without it.
  const strategy = input.dodgeCharged ? "DODGE_SPECIALS" : input.energyResolveBug ? "CINEMATIC_ATTACK_WHEN_POSSIBLE" : "LEGACY_RAID_STRATEGY";
  const numParty = partySize(input.partyPower, trainers);
  const adventureEffects = toServerEffects(input.adventureEffect);
  // One trainer never boosts their own attacks.
  const benchBoost =
    trainers > 1
      ? [...new Set(input.team.pokemon.map((p) => p.pokemonId))].filter((id) => BOOST_FROM_THE_BENCH.includes(id))
      : [];

  const fight: Record<string, unknown> = {
    attackers,
    defenders: [
      {
        pokemonId: input.boss.pokemonId,
        boss: raid.tier,
        cpMultiplier: input.boss.cpMultiplier,
        individualAttack: 15,
        individualDefense: 15,
        move1: input.boss.fastMove ? toServerMove(input.boss.fastMove) : "RANDOM",
        move2: input.boss.chargedMove ? toServerMove(input.boss.chargedMove) : "RANDOM",
      },
    ],
    strategy,
    dodgeStrategy: "DODGE_100",
    // The boss attacks at random; the server plays the battle many times and averages.
    defenseStrategy: "DEFENSE_RANDOM_MC",
    monteCarlo: "DEFENSE_RANDOM_MC",
    aggregation: "AVERAGE",
    // The same input gives the same answer.
    seed: "1",
    includeDetails: true,
    weatherCondition: toServerWeather(input.weather),
    rejoinMs: toServerRejoin(input.relobbySeconds),
    numParty,
  };
  if (input.catchTank !== undefined) fight.soloTechniques = ["CATCH_TANK"];
  if (adventureEffects.length) fight.adventureEffects = adventureEffects;
  if (benchBoost.length) fight.primalAssistants = benchBoost;
  if (input.usePurifiedGems && input.raidMode.endsWith("shadow")) fight.usePurifiedGems = true;

  if (input.raidMode === "raid-t7-supermega") {
    // Without this the server assumes enough Megas to break the boss's shields.
    fight.superMegaLobby = { trainers, megaTrainers: trainers, assistantsSwapToMega: true };
  } else if (trainers > 1) {
    fight.assistants = Array.from({ length: trainers - 1 }, () => ({
      attackers,
      friendLevel: toServerFriendship(input.team.friendship),
      strategy,
      dodgeStrategy: "DODGE_100",
      numParty,
      ...(adventureEffects.length ? { adventureEffects } : {}),
    }));
  }
  return fight;
}

type Combatant = {
  type?: string;
  index?: number;
  group?: number;
};

type CombatEvent = {
  attacker?: Combatant;
  defender?: Combatant;
  damage?: number;
  attackMove?: string;
  currentTime?: number;
  energy?: number;
};

type CombatantStats = {
  damageDealt?: number;
  combatTime?: number;
  startHp?: number;
  endHp?: number;
  maxHp?: number;
  pokemon?: string;
  combatantInfo?: Combatant;
};

/** The part of the server's `FightResult` that is read here. Zero and false are left out by it. */
export type ServerResult = {
  win?: boolean;
  winRatio?: number;
  numSims?: number;
  totalCombatTime?: number;
  effectiveCombatTime?: number;
  power?: number;
  deaths?: number;
  effectiveDeaths?: number;
  tdo?: number;
  combatants?: CombatantStats[];
  combatResult?: CombatEvent[];
};

const isBoss = (c?: Combatant) => c?.type === "COMBATANT_DEFENDER";

/** What a fainted Pokémon costs on the server before the next one is in; a relobby comes on top. */
const SWAP_MS = 1000;

/**
 * The server's answer as the page needs it: the Pokémon in the places of the page, and without the hits on a Pokémon that is not in yet: the
 * server lists them, but they take no HP.
 */
export function onPage(input: RaidInput, result: ServerResult): ServerResult {
  const order = serverOrder(input);
  const placed = (c?: Combatant) => (c && !isBoss(c) ? { ...c, index: order[c.index ?? 0] ?? c.index } : c);
  const inAt = new Map<number, number>();
  return {
    ...result,
    combatants: result.combatants?.map((c) => ({ ...c, combatantInfo: placed(c.combatantInfo) })),
    combatResult: result.combatResult?.filter((e) => {
      const time = e.currentTime ?? 0;
      const trainer = (isBoss(e.attacker) ? e.defender : e.attacker)?.group ?? 0;
      if (e.attackMove === "REVIVE") inAt.set(trainer, time + SWAP_MS);
      if (e.attackMove === "REJOIN") inAt.set(trainer, time + toServerRejoin(input.relobbySeconds));
      return !(isBoss(e.attacker) && e.damage && time < (inAt.get(trainer) ?? 0));
    }).map((e) => ({ ...e, attacker: placed(e.attacker), defender: placed(e.defender) })),
  };
}

/** The first trainer's Pokémon in the typical battle, one entry per place in the team. */
export function toShares(result: ServerResult, pokemonIds: string[]): PokemonShare[] {
  const time = pokemonIds.map(() => 0);
  const shares = pokemonIds.map((pokemonId, slot) => ({ slot, pokemonId, damage: 0, dps: 0, deaths: 0 }));
  for (const c of result.combatants ?? []) {
    const slot = c.combatantInfo?.index ?? 0;
    if (isBoss(c.combatantInfo) || (c.combatantInfo?.group ?? 0) !== 0 || !shares[slot]) continue;
    shares[slot].damage += c.damageDealt ?? 0;
    shares[slot].deaths += (c.endHp ?? 0) <= 0 ? 1 : 0;
    time[slot] += c.combatTime ?? 0;
  }
  shares.forEach((share, i) => {
    share.dps = time[i] > 0 ? share.damage / (time[i] / 1000) : 0;
  });
  return shares;
}

/** The typical battle as this site's attack sequence. `hp[i]` is the full HP of the Pokémon in place i. */
export function toBattleLog(result: ServerResult, bossHp: number, hp: number[]): BattleLogEntry[] {
  const log: BattleLogEntry[] = [];
  const taken = new Map<string, number>();
  const energy = new Map<string, number>();
  let bossTaken = 0;
  let bossEnergy = 0;
  for (const event of result.combatResult ?? []) {
    const turn = event.currentTime ?? 0;
    const fromBoss = isBoss(event.attacker);
    const mine = fromBoss ? event.defender : event.attacker;
    const trainer = mine?.group ?? 0;
    const slot = mine?.index ?? 0;
    const key = `${trainer}/${slot}`;
    const base = { turn, currentAttackerIndex: slot, trainer };
    const move = event.attackMove ?? "";
    if (move === "REVIVE" || move === "REJOIN") {
      // The next Pokémon comes in, or the whole team comes back with full HP.
      if (move === "REJOIN") {
        for (const other of [...taken.keys()]) if (other.startsWith(`${trainer}/`)) taken.delete(other);
      } else {
        taken.delete(key);
      }
      energy.delete(key);
      log.push({ ...base, attacker: "attacker", relobby: move === "REJOIN" });
    } else if (fromBoss) {
      bossEnergy = event.energy ?? 0;
      const total = (taken.get(key) ?? 0) + (event.damage ?? 0);
      taken.set(key, total);
      if (event.damage) {
        log.push({ ...base, attacker: "defender", move, damage: event.damage, energy: bossEnergy, stackedDamage: total, health: hp[slot] ?? 0 });
      }
    } else if (move === "DODGE") {
      log.push({ ...base, attacker: "attacker", dodge: true });
    } else if (event.damage) {
      bossTaken += event.damage;
      energy.set(key, event.energy ?? 0);
      log.push({ ...base, attacker: "attacker", move, damage: event.damage, energy: event.energy ?? 0, stackedDamage: bossTaken, health: bossHp });
    }
  }
  return log;
}

/** The server's answer in this site's words. Throws when the answer is not a finished battle. */
export function toRaidAnswer(input: RaidInput, answer: ServerResult): RaidAnswer {
  const result = onPage(input, answer);
  const raid = RAID_TIERS[input.raidMode];
  const trainers = Math.min(20, Math.max(1, Math.round(input.trainers)));
  const { totalCombatTime = 0, effectiveCombatTime = 0, numSims = 0, power = 0 } = result;
  if (!(totalCombatTime > 0) || !(effectiveCombatTime > 0) || !(numSims > 0)) {
    throw new Error("The Pokebattler server sent an answer without a battle.");
  }
  const winRatio = result.winRatio ?? 0;
  // `effectiveCombatTime` and `effectiveDeaths` are one trainer's, as if they had to do it alone.
  const timeToWinMs = winRatio === 1 ? totalCombatTime : effectiveCombatTime / trainers;
  // `deaths` is a whole number. For one trainer `effectiveDeaths` is the average itself, also for wins.
  const deaths = winRatio === 1 && trainers > 1 ? (result.deaths ?? 0) : (result.effectiveDeaths ?? 0) / trainers;
  const timeLimitMs = raid.seconds * 1000;
  const ids = input.team.pokemon.map((p) => p.pokemonId);
  const hp = ids.map((_, slot) => {
    const seen = (result.combatants ?? []).find((c) => !isBoss(c.combatantInfo) && (c.combatantInfo?.index ?? 0) === slot);
    return seen?.maxHp ?? 0;
  });
  const boss = (result.combatants ?? []).filter((c) => isBoss(c.combatantInfo));
  const lastBossHp = Math.min(raid.hp, ...boss.map((c) => c.endHp ?? 0));
  // `power` is the share of the boss's HP that one trainer takes in the timer. For an enraged Shadow
  // boss it is weighted, so there the damage is that of the typical battle.
  const share = input.raidMode.endsWith("shadow") ? 1 - Math.max(0, lastBossHp) / raid.hp : power * trainers;
  const damage = winRatio === 1 ? raid.hp : raid.hp * Math.min(1, share);
  const log = toBattleLog(result, raid.hp, hp);
  return {
    engine: "pokebattler",
    battles: numSims,
    winRatio,
    timeToWinMs,
    timeLimitMs,
    bossHp: raid.hp,
    damage,
    dpsPerTrainer: raid.hp / (timeToWinMs / 1000) / trainers,
    deaths,
    relobbies: Math.floor(deaths / ids.length),
    typicalBattle: {
      timeMs: log.length ? log[log.length - 1].turn : 0,
      won: boss.length > 0 && lastBossHp <= 0,
      pokemon: toShares(result, ids),
      log,
    },
    notes: raidNotes(input),
  };
}

/** What differs between the engines for exactly this input. */
export function raidNotes(input: RaidInput): string[] {
  const notes = ["Pokebattler stops at the raid timer and after two relobbies; longer times are estimates."];
  if (input.raidMode.endsWith("shadow")) {
    notes.push("An enraged Shadow boss gets stronger, but it does not get more HP on Pokebattler.");
  }
  if (input.raidMode === "raid-t7-supermega") {
    notes.push("On Pokebattler every trainer brings the Mega of the team in when the shields come up, and the other trainers have no friendship bonus.");
  }
  return notes;
}
