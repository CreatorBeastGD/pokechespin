/**
 * The best three Pokémon for a role in a Max battle. Pure: what a Pokémon does and takes comes from the battle
 * engine, which has it from PoGoAPI, and the teams fit what the bots do with them (ownRule in multiplayer/bots.ts).
 */
import { Calculator } from "./calculations";
import { bestCharged, chargeRate } from "./multiplayer/bots";
import { compareValues, type GameData, type MemberValues } from "./multiplayer/engine";
import type { BattleSetup, Seat, TeamMember } from "./multiplayer/types";

export type TeamRole = NonNullable<Seat["role"]>;
export type MaxBattle = Pick<BattleSetup, "raidMode" | "boss" | "weather">;

export const TEAM_ROLES: { role: TeamRole; name: string }[] = [
  { role: "attack", name: "Attacker" },
  { role: "tank", name: "Tank" },
  { role: "heal", name: "Healer" },
];
/** The strategies of the Max battle calculator. */
export const ROLE_OF_STRATEGY: Record<string, TeamRole> = { dmg: "attack", tank: "tank", heal: "heal" };

/** Attacks of the boss that the one who charges the meter should survive. More do not make it better. */
const ATTACKS_IN_FRONT = 4;
/** The others are only in front for their Max moves. */
const ATTACKS_ON_THE_BENCH = 2;

interface Rated {
  /** Its place in the list that was given. */
  index: number;
  species: string;
  values: MemberValues;
  /** Max meter per ms. */
  rate: number;
  /** How many attacks of the boss it survives, without and with all the shields it can have. */
  lasts: number;
  lastsShielded: number;
}
type Score = (r: Rated) => number[];

/** A Gigantamax or Crowned form is the same species. */
export const speciesOf = (id: string) => id.replace(/_(GIGANTAMAX|CROWNED_SWORD_FORM|CROWNED_SHIELD_FORM)$/, "");

/** A custom battle of the calculator is rated like the strongest one of its kind. */
const ratedAs = (raidMode: string) => (raidMode === "raid-custom-dmax" ? "raid-t5-dmax" : raidMode === "raid-custom-gmax" ? "raid-t6-gmax" : raidMode);

function rateAll(members: TeamMember[], battle: MaxBattle, data: GameData): Rated[] {
  return compareValues({ ...battle, raidMode: ratedAs(battle.raidMode) }, members, data).flatMap((values, index) => {
    if (!values) return [];
    const { everybody, dodged } = values.fromBoss;
    const taken = Math.max(1, (everybody[0] + dodged[0]) / 2);
    return [{
      index, values, species: speciesOf(values.pokemonId), rate: chargeRate(values, values[bestCharged(values)]!),
      lasts: values.maxHp / taken, lastsShielded: (values.maxHp + values.maxShield) / taken,
    }];
  });
}

const survives = (r: Rated, attacks: number) => Math.min(1, r.lasts / attacks);
// The first number decides, the next ones only between equals.
const ATTACKER: Score = (r) => [r.values.maxAttack.damage * survives(r, ATTACKS_ON_THE_BENCH), r.rate, r.lasts];
const FRONT: Score = (r) => [r.rate * survives(r, ATTACKS_IN_FRONT), r.lasts, r.values.maxAttack.damage];
const TANK: Score = (r) => [r.lastsShielded, r.rate];
const HEALER: Score = (r) => [r.values.spirit * survives(r, ATTACKS_ON_THE_BENCH), r.lastsShielded, r.rate];

/** Whom a role needs, the most important one first. Between the Max phases the bots bring the fastest charger. */
const PLACES: Record<TeamRole, Score[]> = {
  attack: [ATTACKER, FRONT, ATTACKER],
  tank: [TANK, ATTACKER, FRONT],
  heal: [HEALER, TANK, ATTACKER],
};

const better = (a: number[], b: number[]) => {
  const i = a.findIndex((value, j) => value !== b[j]);
  return i >= 0 && a[i] > b[i];
};

function choose(rated: Rated[], role: TeamRole, oncePerSpecies: boolean): Rated[] {
  const team: Rated[] = [];
  for (const score of PLACES[role]) {
    let best: { one: Rated; score: number[] } | null = null;
    for (const one of rated) {
      if (team.some((t) => t === one || (oncePerSpecies && t.species === one.species))) continue;
      const its = score(one);
      if (!best || better(its, best.score)) best = { one, score: its };
    }
    if (best) team.push(best.one);
  }
  return team;
}

/** The places in `members` of up to three Pokémon for the role, in order. Each one is a Pokémon of its own. */
export const chooseTeam = (members: TeamMember[], battle: MaxBattle, role: TeamRole, data: GameData): number[] =>
  choose(rateAll(members, battle, data), role, false).map((r) => r.index);

// ---------------------------------------------------------------- bots

export const BOT_LEVELS = [30, 40, 50];
export const BOT_MAX_LEVELS = [1, 2, 3];
const NOT_USED = ["RETURN", "FRUSTRATION", "AEROBLAST_PLUS_PLUS", "SACRED_FIRE_PLUS_PLUS"];

/** Every Pokémon that can Dynamax now, with each pair of its moves. */
function released(level: number, maxLevel: number, data: GameData): TeamMember[] {
  const byId = new Map(data.pokemon.map((p) => [p.pokemonId, p]));
  return [...new Set(Calculator.DynamaxPokemon)].flatMap((pokemonId) => {
    const pokemon = byId.get(pokemonId);
    const charged = ((pokemon?.cinematicMoves ?? []) as string[]).filter((id) => !NOT_USED.includes(id));
    return ((pokemon?.quickMoves ?? []) as string[]).flatMap((fastMove) => charged.map((chargedMove): TeamMember => ({
      pokemonId, stats: [level, 15, 15, 15], fastMove, chargedMove, secondChargedMove: null, maxMoves: [maxLevel, maxLevel, maxLevel],
    })));
  });
}

export type RoleTeams = Record<TeamRole, TeamMember[]>;

const KEPT = 12;
const made = new WeakMap<GameData, Map<string, RoleTeams>>();

/** For each role the best team of released Pokémon at this level, all three Max moves at `maxLevel`. */
export function botTeams(battle: MaxBattle, level: number, maxLevel: number, data: GameData): RoleTeams {
  const key = JSON.stringify([battle.raidMode, battle.weather, battle.boss.pokemonId, battle.boss.fastMove, battle.boss.chargedMove, level, maxLevel]);
  const before = made.get(data) ?? new Map<string, RoleTeams>();
  made.set(data, before);
  const known = before.get(key);
  if (known) return known;
  const members = released(level, maxLevel, data);
  const rated = rateAll(members, battle, data);
  const team = (role: TeamRole) => choose(rated, role, true).map((r) => members[r.index]);
  const teams: RoleTeams = { attack: team("attack"), tank: team("tank"), heal: team("heal") };
  if (before.size >= KEPT) before.delete(before.keys().next().value!);
  before.set(key, teams);
  return teams;
}


// ---------------------------------------------------------------- what each Pokémon of a team is for

export type JobName = "Attacker" | "Charger" | "Tank" | "Healer" | "Backup";
export interface Job { job: JobName; does: string }

const CHARGER: Job = { job: "Charger", does: "Fight with it between the Max phases. It fills the Max Meter fastest." };
/** The jobs of PLACES, in the same order. */
const JOBS: Record<TeamRole, Job[]> = {
  attack: [
    { job: "Attacker", does: "Swap to it when a Max phase starts, then use Max Attack." },
    CHARGER,
    { job: "Backup", does: "Bring it in when one of the other two has fainted." },
  ],
  tank: [
    { job: "Tank", does: "It absorbs the boss's attacks for the team. Swap to it when a Max phase starts and use Max Guard. Then the boss aims at it: dodge, so that the shield lasts." },
    { job: "Attacker", does: "Swap to it instead when a Max phase starts and your Tank still has its shield. Use Max Attack." },
    CHARGER,
  ],
  heal: [
    { job: "Healer", does: "Swap to it when a Max phase starts and somebody is hurt. Max Spirit heals the whole group." },
    { job: "Tank", does: "Fight with it between the Max phases. It survives the most attacks." },
    { job: "Attacker", does: "Swap to it when a Max phase starts and nobody is hurt, then use Max Attack." },
  ],
};
const NEEDS: Partial<Record<JobName, { move: 1 | 2; name: string }>> = { Tank: { move: 1, name: "Max Guard" }, Healer: { move: 2, name: "Max Spirit" } };

/** The job of each Pokémon of a team that plays this role, in the order of the team. `null`: unknown in this battle. */
export function jobsOf(team: TeamMember[], battle: MaxBattle, role: TeamRole, data: GameData): (Job | null)[] {
  const jobs: (Job | null)[] = team.map(() => null);
  choose(rateAll(team, battle, data), role, false).forEach(({ index }, place) => {
    const job = JOBS[role][place];
    const needs = NEEDS[job.job];
    jobs[index] = needs && !team[index].maxMoves?.[needs.move] ? { ...job, does: `${job.does} Its ${needs.name} is not unlocked yet.` } : job;
  });
  return jobs;
}

/** The one that should fight first: a battle begins with the first Pokémon of the team. */
export const startsWith = (role: TeamRole): JobName => (role === "heal" ? "Tank" : "Charger");
/** The one for the Max phases. */
export const maxPick = (role: TeamRole): JobName => JOBS[role][0].job;
