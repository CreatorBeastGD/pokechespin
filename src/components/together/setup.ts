/**
 * What a battle needs before it can begin: the boss, the trainers and their teams. Pure functions.
 * The Max battle calculator keeps everything in its address, so a battle can be taken from there.
 */
import { ROLE_OF_STRATEGY, botTeams, type TeamRole } from "../../../lib/max-team";
import type { GameData } from "../../../lib/multiplayer/engine";
import type { BattleSetup, TeamMember } from "../../../lib/multiplayer/types";

export type Role = TeamRole;

export const ROLES: { role: Role; name: string; does: string }[] = [
  { role: "attack", name: "Attacker", does: "uses Max Attack" },
  { role: "tank", name: "Tank", does: "takes hits and uses Max Guard" },
  { role: "heal", name: "Healer", does: "uses Max Spirit for everybody" },
];

export const TIERS: { mode: string; name: string }[] = [
  { mode: "raid-t1-dmax", name: "Tier 1 Max Battle" },
  { mode: "raid-t2-dmax", name: "Tier 2 Max Battle" },
  { mode: "raid-t3-dmax", name: "Tier 3 Max Battle" },
  { mode: "raid-t4-dmax", name: "Tier 4 Max Battle" },
  { mode: "raid-t5-dmax", name: "Tier 5 Max Battle" },
  { mode: "raid-t6-gmax", name: "Gigantamax Battle" },
];

/** The names of the calculator. */
export const WEATHER: { id: string; name: string }[] = [
  { id: "EXTREME", name: "No weather boost" },
  { id: "CLOUDY", name: "Cloudy" },
  { id: "RAINY", name: "Rainy" },
  { id: "SUNNY", name: "Sunny" },
  { id: "PARTLY_CLOUDY", name: "Partly Cloudy" },
  { id: "WINDY", name: "Windy" },
  { id: "SNOW", name: "Snow" },
  { id: "FOG", name: "Fog" },
];

export const TEAM_SIZE = 3;
export const MAX_TRAINERS = 4;
const NAME_LENGTH = 20;

/** A team while it is being chosen. `null` is an empty place. */
export type DraftTeam = (TeamMember | null)[];

export const emptyTeam = (): DraftTeam => Array(TEAM_SIZE).fill(null);

/** The team when every place has a Pokémon with both moves, else `null`. */
export function finished(team: DraftTeam): TeamMember[] | null {
  const members = team.filter((m): m is TeamMember => Boolean(m?.pokemonId && m.fastMove && m.chargedMove));
  return members.length === TEAM_SIZE ? members : null;
}

const between = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const list = (text: string | null) => (text ? text.split(",") : []);

function numbers(text: string | null, usual: number[], limits: [number, number][]): number[] {
  const given = list(text).map(Number);
  return usual.map((value, i) => (Number.isFinite(given[i]) ? between(given[i], ...limits[i]) : value));
}

const IV: [number, number] = [0, 15];

/** The Pokémon in place `slot` of trainer `member`, both counted from 1. */
function memberFrom(params: URLSearchParams, member: number, slot: number): TeamMember | null {
  const place = `${member}${slot}`;
  const pokemonId = params.get(`attacker${place}`);
  const fastMove = params.get(`attacker_fast_attack${place}`);
  const chargedMove = params.get(`attacker_cinematic_attack${place}`);
  if (!pokemonId || !fastMove || !chargedMove) return null;
  return {
    pokemonId,
    stats: numbers(params.get(`attacker_stats${place}`), [50, 15, 15, 15], [[1, 51], IV, IV, IV]) as TeamMember["stats"],
    fastMove,
    chargedMove,
    secondChargedMove: params.get(`attacker_cinematic_attack${place}_2`) || null,
    maxMoves: numbers(params.get(`attacker_max_moves${place}`), [1, 0, 0], [[1, 3], [0, 3], [0, 3]]) as TeamMember["maxMoves"],
  };
}

export const teamFrom = (params: URLSearchParams, member: number): DraftTeam =>
  Array.from({ length: TEAM_SIZE }, (_, slot) => memberFrom(params, member, slot + 1));

const USUAL_ROLES: Role[] = ["attack", "tank", "heal", "attack"];

export type DraftSeat = {
  role: Role;
  /** The own team, or the one the calculator has for this trainer. */
  team: DraftTeam;
  /** A bot takes the best team for its role instead of `team`, at this level and with Max moves of `maxLevel`. */
  roleTeam: boolean;
  level: number;
  maxLevel: number;
  friendship: number;
  mushroom: boolean;
  adventureEffect: string;
};
const USUAL_BOT = { level: 40, maxLevel: 2 };

/** A battle while it is being put together. The first seat is the one of whoever makes the room. */
export type Draft = {
  raidMode: string;
  weather: string;
  boss: { pokemonId: string; fastMove: string; chargedMove: string };
  helpers: number;
  seats: DraftSeat[];
};

/** The battle that is open in the calculator. What is not in the address gets its usual value. */
export function draftFrom(params: URLSearchParams): Draft {
  const mode = params.get("raid_mode") ?? "";
  const weather = params.get("weather") ?? "";
  const roles = list(params.get("strategy"));
  const shrooms = list(params.get("shroom"));
  const friends = list(params.get("friendship"));
  const effects = list(params.get("adv_effect"));
  const given = Number(params.get("num_members"));
  // Without a battle from the calculator there are four trainers.
  const trainers = params.has("defender") && given >= 1 ? Math.min(MAX_TRAINERS, Math.trunc(given)) : MAX_TRAINERS;
  return {
    raidMode: TIERS.some((t) => t.mode === mode) ? mode : TIERS[0].mode,
    weather: WEATHER.some((w) => w.id === weather) ? weather : WEATHER[0].id,
    boss: {
      pokemonId: params.get("defender") ?? "",
      fastMove: params.get("defender_fast_attack") ?? "",
      chargedMove: params.get("defender_cinematic_attack") ?? "",
    },
    helpers: between(Math.trunc(Number(params.get("helper_bonus"))) || 0, 0, 15),
    seats: Array.from({ length: trainers }, (_, i) => {
      const team = teamFrom(params, i + 1);
      return {
        role: ROLE_OF_STRATEGY[roles[i]] ?? USUAL_ROLES[i],
        team,
        roleTeam: !finished(team),
        ...USUAL_BOT,
        friendship: between(Math.trunc(Number(friends[i])) || 0, 0, 5),
        mushroom: shrooms[i] === "true",
        adventureEffect: ["blade", "bash", "cannon"].includes(effects[i]) ? effects[i] : "none",
      };
    }),
  };
}

/** The calculator has custom battles that a room cannot play. */
export const isCustom = (params: URLSearchParams) => (params.get("raid_mode") ?? "").startsWith("raid-custom");

/** The same battle with more or fewer trainers. */
export function withTrainers(draft: Draft, trainers: number): Draft {
  const added = (i: number): DraftSeat => ({ role: USUAL_ROLES[i], team: emptyTeam(), roleTeam: true, ...USUAL_BOT, friendship: 0, mushroom: false, adventureEffect: "none" });
  return { ...draft, seats: Array.from({ length: trainers }, (_, i) => draft.seats[i] ?? added(i)) };
}

/** What is still to be chosen, in words, or `null` when the room can be made. */
export function missing(draft: Draft): string | null {
  if (!draft.boss.pokemonId) return "Choose a boss.";
  if (!draft.boss.fastMove || !draft.boss.chargedMove) return "Choose both attacks of the boss.";
  if (!finished(draft.seats[0].team)) return "Choose three Pokémon for your team.";
  return null;
}

export const cleanName = (name: string) => name.replace(/\s+/g, " ").trim().slice(0, NAME_LENGTH);

/** Seeds are whole numbers from 1. */
export const newSeed = (random: () => number = Math.random): number => 1 + Math.floor(random() * 2_000_000_000);

/** What a bot plays with, or `null` while the boss is not chosen. */
export function botTeam(draft: Draft, seat: DraftSeat, data: GameData): TeamMember[] | null {
  const own = seat.roleTeam ? null : finished(seat.team);
  if (own) return own;
  const { raidMode, weather, boss } = draft;
  if (!boss.pokemonId || !boss.fastMove || !boss.chargedMove) return null;
  try {
    const team = botTeams({ raidMode, weather, boss }, seat.level, seat.maxLevel, data)[seat.role];
    return team.length ? team : null;
  } catch {
    // A boss that is not known here. The room says so.
    return null;
  }
}

/** The battle as the room gets it. */
export function toSetup(draft: Draft, name: string, seed: number, data: GameData): BattleSetup {
  const own = finished(draft.seats[0].team);
  if (!own) throw new Error("The first team is not complete.");
  return {
    kind: "max",
    raidMode: draft.raidMode,
    boss: { ...draft.boss },
    weather: draft.weather,
    ...(draft.helpers ? { helpers: draft.helpers } : {}),
    seed,
    seats: draft.seats.map((seat, i) => ({
      name: i === 0 ? name : "",
      bot: i !== 0,
      ...(i === 0 ? {} : { role: seat.role }),
      team: (i === 0 ? null : botTeam(draft, seat, data)) ?? own,
      friendship: seat.friendship,
      ...(seat.mushroom ? { mushroom: true } : {}),
      ...(seat.adventureEffect !== "none" ? { adventureEffect: seat.adventureEffect } : {}),
    })),
  };
}

/** What a trainer is called on the screen. */
export const seatName = (setup: BattleSetup, seat: number, you: number): string =>
  seat === you ? "You" : setup.seats[seat]?.name || `Bot ${seat + 1}`;

/** A team that was saved on this device. Anything else gives an empty one. */
export function readTeam(saved: string | null): DraftTeam {
  try {
    const team = JSON.parse(saved ?? "") as DraftTeam;
    const good = (m: TeamMember | null) =>
      m && typeof m.pokemonId === "string" && typeof m.fastMove === "string" && typeof m.chargedMove === "string" && Array.isArray(m.stats) && m.stats.length === 4 ? m : null;
    return emptyTeam().map((_, i) => good(team[i]));
  } catch {
    return emptyTeam();
  }
}

export const readRole = (saved: string | null): Role | null => ROLES.find(({ role }) => role === saved)?.role ?? null;
