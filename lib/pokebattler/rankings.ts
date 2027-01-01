/**
 * Max Battle rankings of one boss from the Pokebattler server.
 *
 * The server plays thousands of battles for one ranking, so it is asked only for the lists that it has
 * calculated in advance: level 40, no weather, no adventure effect, and only the bosses in its own list
 * (`GET /raids`). Everything else is an `UnsupportedError` and stays with this site's calculation.
 */
import { PokebattlerError, ask, readJson, send, sendPatiently, type AskOptions } from "./client";
import { UnsupportedError } from "./mapping";

/** The lists of the page: "Best Attackers", "Best Tanks" and "Best Chargers". */
export type MaxList = "attackers" | "tanks" | "chargers";

const SORTS: Record<MaxList, string> = { attackers: "ESTIMATOR", tanks: "TANK", chargers: "METER_CHARGE" };

export const MAX_TIERS: Record<string, string> = {
  "raid-t1-dmax": "RAID_LEVEL_1_MAX",
  "raid-t2-dmax": "RAID_LEVEL_2_MAX",
  "raid-t3-dmax": "RAID_LEVEL_3_MAX",
  "raid-t4-dmax": "RAID_LEVEL_4_MAX",
  "raid-t5-dmax": "RAID_LEVEL_5_MAX",
  "raid-t6-gmax": "RAID_LEVEL_6_MAX",
};

/** This site has one Gigantamax Toxtricity, the server names its form. */
const BOSS_NAMES: Record<string, string> = { TOXTRICITY_GIGANTAMAX: "TOXTRICITY_AMPED_GIGANTAMAX" };
export const toServerBoss = (pokemonId: string): string => BOSS_NAMES[pokemonId] ?? pokemonId;

/** The other way round, for the Pokémon in a list. A name that this site does not have stays as it is. */
const OWN_NAMES: Record<string, string> = { TOXTRICITY_AMPED_GIGANTAMAX: "TOXTRICITY_GIGANTAMAX", TOXTRICITY_AMPED_FORM: "TOXTRICITY" };
export const toOwnName = (pokemonId: string): string => OWN_NAMES[pokemonId] ?? pokemonId;

export type MaxRankingInput = {
  pokemonId: string;
  /** This site's raid mode: `raid-t5-dmax`, ... */
  raidMode: string;
  weather: string;
  level: number;
  dynamaxCannon: boolean;
  /** The page ranks the player's own Pokémon. */
  pokebox: boolean;
};

export type RankedPokemon = {
  /** From 1, in the server's order. */
  rank: number;
  pokemonId: string;
  fastMove: string;
  /** `null`: better without a charged move. */
  chargedMove: string | null;
  /** Damage of its Max Moves per minute of battle. The attackers' order. */
  maxDamagePerMinute: number;
  /** Max energy per second on the field. */
  maxEnergyPerSecond: number;
  /** Share of the battles in which it survives two Large attacks in a row, 0 to 1. */
  survivesTwoLarge: number;
  /** Average share of the time until the boss enrages that it stays on the field, 0 to 1. */
  staysUntilEnrage: number;
  /** Average time until it faints, or until the end of the battle. */
  firstFaintMs: number;
};

export type RaidsFeed = {
  tiers: {
    tier: string;
    info?: { guessTier?: string };
    raids?: { pokemon?: string; pokemonId?: string; bossStats?: { hp: number; cpm: number } }[];
  }[];
  dynamaxPokemon?: string[];
};

type RankingResult = {
  attackRating?: number;
  meterChargeRate?: number;
  spreadSurvivalFraction?: number;
  survivedToEnrage?: number;
  firstBodySurvivalMs?: number;
};
/** The part of the server's ranking that is read here. Zero is left out by it. */
export type ServerRanking = {
  sortType?: string;
  attackers?: {
    pokemonId: string;
    randomMove?: { defenders?: { pokemonId: string; cp?: number; byMove?: { move1: string; move2?: string; result?: RankingResult }[] }[] };
  }[];
};

/** Same question, same address: these exact options are the ones that are calculated in advance. */
export function toMaxRankingPath(input: MaxRankingInput, sort: string): string {
  const tier = MAX_TIERS[input.raidMode];
  if (!tier) throw new UnsupportedError("The Pokebattler server has no ranking for this kind of Max Battle.");
  if (input.pokebox) throw new UnsupportedError("The Pokebattler server does not know your Pokébox here.");
  if (input.level !== 40) throw new UnsupportedError("The Pokebattler server has this ranking only for level 40.");
  if (input.weather !== "EXTREME") throw new UnsupportedError("The Pokebattler server has this ranking only without weather.");
  if (input.dynamaxCannon) throw new UnsupportedError("The Pokebattler server has this ranking only without the Dynamax Cannon effect.");
  return (
    `raids/defenders/${encodeURIComponent(toServerBoss(input.pokemonId))}/levels/${tier}/attackers/levels/40` +
    `/strategies/CINEMATIC_ATTACK_WHEN_POSSIBLE/DEFENSE_RANDOM_MC?sort=${sort}&weatherCondition=NO_WEATHER` +
    "&dodgeStrategy=DODGE_100&aggregation=AVERAGE&includeLegendary=true&includeShadow=true" +
    "&attackerTypes=POKEMON_TYPE_ALL&adventureEffects=&numParty=1"
  );
}

/** The boss as the server plays it at this difficulty, or `null` when it has no ranking of it. */
export function findMaxBoss(feed: RaidsFeed, input: MaxRankingInput): { hp: number; cpm: number } | null {
  const tier = MAX_TIERS[input.raidMode];
  const pokemonId = toServerBoss(input.pokemonId);
  for (const group of feed.tiers) {
    if (!tier || !group.tier.includes("_MAX") || (group.info?.guessTier ?? group.tier) !== tier) continue;
    const raid = group.raids?.find((r) => (r.pokemon ?? r.pokemonId) === pokemonId);
    if (raid) return raid.bossStats ?? { hp: 0, cpm: 0 };
  }
  return null;
}

let feed: Promise<RaidsFeed> | null = null;

/** The server's list of bosses, asked once. */
function raidsFeed(): Promise<RaidsFeed> {
  if (!feed) {
    feed = sendPatiently("raids", { headers: { Accept: "application/json" } }, new AbortController().signal).then((r) => readJson<RaidsFeed>(r));
    feed.catch(() => {
      feed = null;
    });
  }
  return feed;
}

/** For tests. */
export function forgetRaidsFeed(): void {
  feed = null;
}

/** The ranking, best first, each Pokémon with its best moves. An answer without a list is an error, not an empty list. */
export function toMaxRanking(answer: ServerRanking): RankedPokemon[] {
  const counters = answer.attackers?.[0]?.randomMove?.defenders ?? [];
  if (!counters.length) throw new PokebattlerError("broken", "The Pokebattler server sent an answer without a ranking.");
  // The server writes the best one last: Pokémon and movesets.
  return [...counters].reverse().map((counter, i) => {
    const best = counter.byMove?.[counter.byMove.length - 1];
    if (!best?.result) throw new PokebattlerError("broken", "The Pokebattler server sent a ranking without moves.");
    const { attackRating = 0, meterChargeRate = 0, spreadSurvivalFraction = 0, survivedToEnrage = 0, firstBodySurvivalMs = 0 } = best.result;
    return {
      rank: i + 1,
      pokemonId: counter.pokemonId,
      fastMove: best.move1,
      chargedMove: best.move2 && best.move2 !== "MOVE_NONE" ? best.move2 : null,
      // The rating is this damage divided by 2000 (ATTACK_DAMAGE_PER_MINUTE_DIVISOR of the server).
      maxDamagePerMinute: attackRating * 2000,
      maxEnergyPerSecond: meterChargeRate,
      survivesTwoLarge: spreadSurvivalFraction,
      staysUntilEnrage: survivedToEnrage,
      firstFaintMs: firstBodySurvivalMs,
    };
  });
}

/** Too many requests, or no room or time now. The server goes on calculating, so it is never asked again by itself. */
const isBusy = (status: number) => status === 429 || (status >= 502 && status <= 524);

export async function askRanking(path: string, signal: AbortSignal): Promise<ServerRanking> {
  const response = await send(path, { headers: { Accept: "application/json" } }, signal);
  if (isBusy(response.status)) {
    throw new PokebattlerError("busy", "The Pokebattler server is busy or still calculates this ranking.");
  }
  return readJson<ServerRanking>(response);
}

/**
 * One list for one boss. Throws `UnsupportedError` when the server has no such list, `PokebattlerError`
 * when it does not answer, and an `AbortError` when it was cancelled.
 */
export async function maxRanking(list: MaxList, input: MaxRankingInput, options: AskOptions): Promise<RankedPokemon[]> {
  const path = toMaxRankingPath(input, SORTS[list]);
  return ask(path, options, async (signal) => {
    if (!findMaxBoss(await raidsFeed(), input)) {
      throw new UnsupportedError("The Pokebattler server has no ranking for this boss at this difficulty.");
    }
    return toMaxRanking(await askRanking(path, signal));
  });
}
