/**
 * The battle, one step at a time. No clock, no network, no Math.random: the same setup, seed and actions give the
 * same battle, in the room server and in the browser.
 *
 * Damage, HP, timings, energy and Max moves come from PoGoAPI and Calculator; the order of things is that of
 * PoGoAPI.AdvancedSimulationDynamax, where it does not depend on a simulated player. Everything that PoGoAPI can
 * tell is asked once, in createBattle; a step only does sums.
 */
import { Calculator } from "../calculations";
import { PoGoAPI } from "../PoGoAPI";
import { Data } from "../special-data";
import { COUNTDOWN_MS, MAX_ENTRANCE_MS, MAX_TURN_MS, STEP_MS, type Action, type BattleEvent, type BattleSetup, type BattleState, type MemberState, type Seat, type SeatState, type TeamMember } from "./types";

/** The lists of PoGoAPI.getAllPokemonPB, getAllMovesPB and getTypes. */
export interface GameData { pokemon: any[]; moves: any[]; types: any }

/** How many may play and what they bring. */
export const LIMITS = { max: { seats: 4, team: 3 } } as const;

/** One turn, as in the game and in the Pokebattler simulator. */
const DODGE_MS = 500;
// The times and amounts below stand inside AdvancedSimulationDynamax and TurnBasedSimulatorAllyTurn, in ms.
const SWAP_MS = 500;
const FAINT_MS = 1000;
const ORB_EVERY_MS = 15000;
const ORB_STAYS_MS = 10000;
const GUARD_PER_LEVEL = 20;
const SPIRIT_PER_LEVEL = [0, 0.08, 0.12, 0.16, 0.2];
const CHEER = 25;
const TURNS = 3;
const CROWNED_SWORD = "ZACIAN_CROWNED_SWORD_FORM";
const CROWNED_SHIELD = "ZAMAZENTA_CROWNED_SHIELD_FORM";

function maxTimes(raidMode: string) {
  if (raidMode.includes("gmax")) return { limit: 600000, enraged: 190000, desperate: 220000 };
  return { limit: raidMode === "raid-t5-dmax" ? 400000 : 480000, enraged: 270000, desperate: 300000 };
}

const MAX_MODES = ["raid-t1-dmax", "raid-t2-dmax", "raid-t3-dmax", "raid-t4-dmax", "raid-t5-dmax", "raid-t6-gmax", "raid-t6-gmax-standard"];

export interface MoveValues { id: string; type: string; durationMs: number; hitsAfterMs: number; energy: number; damage: number; meter: number }

/** What one Pokémon of a team can do and what the boss can do to it. */
export interface MemberValues {
  pokemonId: string;
  maxHp: number;
  fast: MoveValues;
  charged: MoveValues;
  charged2: MoveValues | null;
  maxAttack: { id: string; damage: number };
  /** Shield of one Max Guard, 0 when it is not unlocked. */
  guard: number;
  maxShield: number;
  startShield: number;
  /** HP that one Max Spirit gives to everybody, 0 when it is not unlocked. */
  spirit: number;
  /** Damage of the boss's attacks: [normal, desperate]. */
  fromBoss: { everybody: [number, number]; single: [number, number]; dodged: [number, number] };
}

export interface BattleValues {
  team: MemberValues[][];
  bossHp: number;
  orb: number;
  boss: { [kind in "everybody" | "single"]: { id: string; type: string; delayMs: number; afterMs: number; durationMs: number } };
  announceMs: number;
  /** How often the boss takes the attack on a single player. */
  singleShare: number;
  times: { limit: number; enraged: number; desperate: number };
}

type Choice = "maxAttack" | "maxGuard" | "maxSpirit";

/** What the players do not see, or know only for themselves. */
interface Hidden {
  /** Attacks planned so far, and the one it plans now. `null` in a browser, which does not know it. */
  attacks: number;
  plan: { single: boolean; announcedAt: number; castsAt: number } | null;
  /** The browser's own copy: the boss does only what has been announced, orbs come from the server. */
  follows: boolean;
  seats: { kept: Action | null; hold: boolean; hit: boolean; choices: Choice[] }[];
}

export interface Battle {
  readonly setup: BattleSetup;
  readonly values: BattleValues;
  readonly state: BattleState;
  readonly hidden: Hidden;
}

// ---------------------------------------------------------------- the values

/** The visitor's own settings (custom moves, doubled bonuses) must not change a battle that others play too. */
function withoutOwnSettings<T>(work: () => T): T {
  const before = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, writable: true, value: { getItem: () => null, setItem: () => undefined } });
  try {
    return work();
  } finally {
    if (before) Object.defineProperty(globalThis, "localStorage", before);
    else delete (globalThis as any).localStorage;
  }
}

/** The end of the turn in which something happens: the lists say 498 ms for a hit at the end of 500. */
const onTurn = (ms: number) => Math.ceil(ms / STEP_MS) * STEP_MS;

const isWhole = (value: unknown, from: number, to: number) => Number.isInteger(value) && (value as number) >= from && (value as number) <= to;

function findPokemon(id: unknown, data: GameData) {
  const found = typeof id === "string" ? PoGoAPI.getPokemonPBByID(id, data.pokemon, true)[0] : null;
  if (!found) throw new Error(`Unknown Pokémon: ${String(id).slice(0, 60)}`);
  return found;
}

function findMove(id: unknown, data: GameData, kind: "fast" | "charged") {
  const found = typeof id === "string" ? PoGoAPI.getMovePBByID(id, data.moves, true) : null;
  if (!found || !(found.durationMs > 0) || (kind === "fast" ? !(found.energyDelta > 0) : !(found.energyDelta < 0))) {
    throw new Error(`Not a ${kind} attack: ${String(id).slice(0, 60)}`);
  }
  return found;
}

/** Throws with a sentence for the visitor when a team cannot be played. */
export function checkTeam(team: TeamMember[], data: GameData): void {
  if (!Array.isArray(team) || !isWhole(team.length, 1, LIMITS.max.team)) throw new Error(`A team has 1 to ${LIMITS.max.team} Pokémon.`);
  for (const member of team) {
    findPokemon(member?.pokemonId, data);
    findMove(member.fastMove, data, "fast");
    findMove(member.chargedMove, data, "charged");
    if (member.secondChargedMove) findMove(member.secondChargedMove, data, "charged");
    const [level, ...ivs]: number[] = Array.isArray(member.stats) ? member.stats : [0];
    if (!isWhole(level * 2, 2, 114) || !Calculator.getCPM(level)) throw new Error("The level of a Pokémon is not right.");
    if (ivs.length !== 3 || !ivs.every((iv) => isWhole(iv, 0, 15))) throw new Error("The IVs of a Pokémon are not right.");
    const max = member.maxMoves ?? [1, 0, 0];
    if (!Array.isArray(max) || max.length !== 3 || !max.every((l) => isWhole(l, 0, 3))) throw new Error("The levels of the Max moves are not right.");
  }
}

/** Throws with a sentence for the visitor when a setup cannot be played. */
export function checkSetup(setup: BattleSetup, data: GameData): void {
  if (setup?.kind !== "max") throw new Error("Only Max battles can be played together for now.");
  if (!MAX_MODES.includes(setup.raidMode)) throw new Error("This kind of battle cannot be played together.");
  if (!Object.hasOwn(Data.weatherBoost, setup.weather)) throw new Error("Unknown weather.");
  if (!isWhole(setup.seed, 0, 2 ** 32 - 1)) throw new Error("The seed is not right.");
  if (setup.helpers != null && !isWhole(setup.helpers, 0, 15)) throw new Error("There can be up to 15 helpers.");
  findPokemon(setup.boss?.pokemonId, data);
  findMove(setup.boss.fastMove, data, "charged");
  findMove(setup.boss.chargedMove, data, "charged");
  if (!Array.isArray(setup.seats) || !isWhole(setup.seats.length, 1, LIMITS.max.seats)) throw new Error(`There are 1 to ${LIMITS.max.seats} seats.`);
  for (const seat of setup.seats) {
    checkTeam(seat?.team, data);
    if (!isWhole(seat.friendship ?? 0, 0, 5)) throw new Error("The friendship level is not right.");
    if (!["none", "blade", "bash", "cannon"].includes(seat.adventureEffect ?? "none")) throw new Error("Unknown adventure effect.");
    if (seat.role != null && !["attack", "tank", "heal"].includes(seat.role)) throw new Error("Unknown role.");
  }
}

/** What the values of the teams depend on, and the values of one Pokémon in one seat. */
function against(setup: Omit<BattleSetup, "seats" | "seed" | "kind">, data: GameData) {
  const { raidMode, weather } = setup;
  const { types, moves } = data;
  const boss = findPokemon(setup.boss.pokemonId, data);
  const everybody = findMove(setup.boss.fastMove, data, "charged");
  const single = findMove(setup.boss.chargedMove, data, "charged");
  const bossStats = PoGoAPI.convertStats([40, 15, 15, 15], raidMode, boss.pokemonId);
  const bossHp = Calculator.getEffectiveStaminaForRaid(boss.stats.baseStamina, boss.stats.raidCP, boss.stats.raidBossCP, raidMode, boss.pokemonId, PoGoAPI.hasDoubleWeaknesses(boss.type, boss.type2, types));

  const valuesOf = (member: TeamMember, seat: Partial<Seat>): MemberValues => {
    const pokemon = findPokemon(member.pokemonId, data);
    const effect = seat.adventureEffect ?? "none";
    const crowned = pokemon.pokemonId === CROWNED_SWORD || pokemon.pokemonId === CROWNED_SHIELD;
    const cannon = effect === "cannon" && !crowned;
    const [attackLevel, guardLevel, spiritLevel] = member.maxMoves ?? [1, 0, 0];

    const damage = (move: any) => Math.floor(PoGoAPI.getDamage(
      pokemon, boss, move, types, member.stats, bossStats,
      [weather, false, false, seat.friendship ?? 0], [weather, false, false, 0], raidMode, seat.mushroom ? 2 : 1,
      PoGoAPI.getDefenseMultiplier(raidMode) * PoGoAPI.getHelperBonusDamage(setup.helpers ?? 0) * (effect === "blade" ? Calculator.BladeBoost(raidMode) : 1),
    ));
    const values = (move: any): MoveValues => {
      const dealt = damage(move);
      return {
        id: move.moveId, type: move.type, durationMs: move.durationMs, hitsAfterMs: Math.min(onTurn(move.damageWindowStartMs ?? move.durationMs), move.durationMs),
        energy: move.energyDelta, damage: dealt, meter: Calculator.getMaxEnergyGain(dealt, bossHp, raidMode, boss.pokemonId),
      };
    };
    const fromBoss = (move: any, share: number) => [false, true].map((desperate) => Math.floor(PoGoAPI.getDamage(
      boss, pokemon, move, types, bossStats, member.stats, [weather, false, false, 0], [weather, false, false, 0], "normal",
      PoGoAPI.getEnrageMultiplier(raidMode, desperate),
      share * PoGoAPI.getDamageMultiplier(raidMode, boss.pokemonId) * (effect === "bash" ? 1 / Calculator.BashBoost(raidMode) : 1),
    ))) as [number, number];

    const fast = findMove(member.fastMove, data, "fast");
    const level = Math.max(1, attackLevel);
    const maxMove = PoGoAPI.getDynamaxAttack(pokemon.pokemonId, fast.type, moves, level, fast);
    if (!maxMove) throw new Error(`No Max attack is known for ${pokemon.pokemonId}.`);
    const stamina = Calculator.getEffectiveStamina(pokemon.stats.baseStamina, member.stats[3], member.stats[0]);
    const guard = GUARD_PER_LEVEL * (guardLevel + (cannon ? 1 : 0));
    return {
      pokemonId: pokemon.pokemonId,
      maxHp: Math.floor(stamina),
      fast: values(fast),
      charged: values(findMove(member.chargedMove, data, "charged")),
      charged2: member.secondChargedMove ? values(findMove(member.secondChargedMove, data, "charged")) : null,
      maxAttack: { id: maxMove.moveId, damage: damage(cannon ? { ...maxMove, power: maxMove.power + (level === 3 ? 100 : 50) } : maxMove) },
      guard,
      maxShield: guard * (pokemon.pokemonId === CROWNED_SHIELD ? 4 : 3),
      startShield: pokemon.pokemonId === CROWNED_SHIELD ? guard : 0,
      spirit: Math.floor(SPIRIT_PER_LEVEL[spiritLevel + (cannon ? 1 : 0)] * stamina),
      fromBoss: { everybody: fromBoss(everybody, 1), single: fromBoss(single, 2), dodged: fromBoss(single, 1) },
    };
  };
  return { boss, everybody, single, bossHp, valuesOf };
}

/** The values of Pokémon that could play this battle, in a seat without bonuses. `null`: this one cannot. */
export function compareValues(setup: Omit<BattleSetup, "seats" | "seed" | "kind">, members: TeamMember[], data: GameData): (MemberValues | null)[] {
  return withoutOwnSettings(() => {
    const { valuesOf } = against(setup, data);
    return members.map((member) => {
      try {
        checkTeam([member], data);
        return valuesOf(member, {});
      } catch {
        return null;
      }
    });
  });
}

function battleValues(setup: BattleSetup, data: GameData): BattleValues {
  const { raidMode } = setup;
  const { boss, everybody, single, bossHp, valuesOf } = against(setup, data);
  const team = setup.seats.map((seat) => seat.team.map((member) => valuesOf(member, seat)));

  const delays = PoGoAPI.getDynamaxRaidDelays(raidMode, boss.pokemonId);
  const after = PoGoAPI.getDynamaxDelayAfterMove(raidMode, boss.pokemonId);
  const attack = (move: any, i: 0 | 1) => ({ id: move.moveId, type: move.type, delayMs: delays[i], afterMs: after[i], durationMs: move.durationMs });
  return {
    team, bossHp, orb: PoGoAPI.GetMaxOrbEnergy(),
    boss: { everybody: attack(everybody, 0), single: attack(single, 1) },
    announceMs: PoGoAPI.getDynamaxDodgeWindow(raidMode, boss.pokemonId),
    singleShare: 1 - single.power / (everybody.power + single.power),
    times: maxTimes(raidMode),
  };
}

// ---------------------------------------------------------------- starting, saving

const newHidden = (seats: number, follows: boolean): Hidden => ({
  attacks: 0, plan: null, follows,
  seats: Array.from({ length: seats }, () => ({ kept: null, hold: false, hit: false, choices: [] })),
});

export function createBattle(setup: BattleSetup, data: GameData): Battle {
  checkSetup(setup, data);
  const values = withoutOwnSettings(() => battleValues(setup, data));
  const state: BattleState = {
    t: -COUNTDOWN_MS, stage: "countdown", maxMeter: 0, maxPhase: 0, maxTurn: 0, maxLeft: 0,
    seats: values.team.map((team) => ({
      active: 0, move: null, hasOrb: false, damage: 0, dodges: 0, faints: 0, chosen: 0,
      members: team.map((m) => ({ hp: m.maxHp, maxHp: m.maxHp, energy: 0, shield: m.startShield, fainted: false })),
    })),
    boss: { hp: values.bossHp, maxHp: values.bossHp, energy: 0, enraged: false, desperate: false, next: null },
  };
  const battle = { setup, values, state, hidden: newHidden(setup.seats.length, false) };
  planAttack(battle, 0);
  return battle;
}

/**
 * For the browser: goes on from the state that the room has sent, so that a tap shows at once. The boss does only what
 * is announced. `battle` is the one made with createBattle; what it knew of holding and kept taps stays.
 */
export function followState(battle: Battle, state: BattleState): Battle {
  const hidden = copyHidden(battle.hidden);
  hidden.plan = null;
  hidden.follows = true;
  state.seats.forEach((seat, i) => {
    const own = hidden.seats[i];
    // A dodge or a swap hits nobody.
    own.hit = seat.move !== null && (seat.move.kind === "dodge" || seat.move.kind === "swap" || seat.move.hitsAt <= state.t);
    // The room is at another move than this copy was: the tap that was kept for after it has been used or forgotten.
    if (state.stage !== "fight" || seat.move?.startedAt !== battle.state.seats[i].move?.startedAt) own.kept = null;
    hidden.seats[i].choices = hidden.seats[i].choices.slice(0, seat.chosen);
    while (hidden.seats[i].choices.length < seat.chosen) hidden.seats[i].choices.push("maxAttack");
  });
  return { ...battle, state: copyState(state), hidden };
}

/** A running battle as text, so that another server can go on with it. */
export const saveBattle = (battle: Battle): string => JSON.stringify({ state: battle.state, hidden: battle.hidden });
export const loadBattle = (setup: BattleSetup, data: GameData, saved: string): Battle => ({ ...createBattle(setup, data), ...JSON.parse(saved) });

const copyState = (s: BattleState): BattleState => ({
  ...s,
  seats: s.seats.map((seat) => ({ ...seat, members: seat.members.map((m) => ({ ...m })), move: seat.move && { ...seat.move } })),
  boss: { ...s.boss, next: s.boss.next && { ...s.boss.next } },
});
const copyHidden = (h: Hidden): Hidden => ({ ...h, plan: h.plan && { ...h.plan }, seats: h.seats.map((s) => ({ ...s, choices: [...s.choices] })) });

// ---------------------------------------------------------------- small helpers

/** The n-th number of a series, 0 to 1. It depends on nothing else, so what players do cannot move the others. */
export function seededRandom(seed: number, series: number, n: number): number {
  const mix = (value: number) => {
    let h = value | 0;
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return h ^ (h >>> 16);
  };
  return (mix(mix(mix(seed + 0x9e3779b9) + series) + n) >>> 0) / 2 ** 32;
}
const KIND_OF_ATTACK = 1, TARGET = 2, ORB = 3;

export const isOut = (seat: SeatState) => seat.members.every((m) => m.fainted);
export const isOver = (state: BattleState) => state.stage === "won" || state.stage === "lost";
const livingSeats = (state: BattleState) => state.seats.map((_, i) => i).filter((i) => !isOut(state.seats[i]));
const activeMember = (state: BattleState, seat: number): MemberState => state.seats[seat].members[state.seats[seat].active];

// ---------------------------------------------------------------- one step

export interface StepResult { battle: Battle; state: BattleState; events: BattleEvent[] }

/**
 * One turn. Takes the actions of its time, then lets STEP_MS pass: on the battle's clock, or in a Max phase on the clock of its entrance and
 * its turns. The battle that is passed in stays as it is.
 */
export function step(before: Battle, actions: readonly Action[] = []): StepResult {
  const taken = take(before, actions);
  const { battle, state, events } = taken;
  if (!isOver(state)) {
    // A Max phase that an orb has just begun has its whole entrance before it.
    if (state.stage === "max") before.state.stage === "max" && passMaxTime(battle, events);
    else passTime(battle, events);
  }
  return taken;
}

/** Only what is begun in a turn, before its time passes. A browser shows it at once. */
export function take(before: Battle, actions: readonly Action[]): StepResult {
  const battle: Battle = { ...before, state: copyState(before.state), hidden: copyHidden(before.hidden) };
  const events: BattleEvent[] = [];
  for (const action of actions) if (!isOver(battle.state)) takeAction(battle, action, events);
  return { battle, state: battle.state, events };
}

function passTime(battle: Battle, events: BattleEvent[]): void {
  const { state } = battle;
  const until = state.t + STEP_MS;
  if (state.stage === "countdown") {
    state.t = Math.min(0, until);
    if (state.t < 0) return;
    state.stage = "fight";
    battle.hidden.seats.forEach((_, seat) => goOn(battle, seat, events));
    return;
  }
  for (;;) {
    const next = nextHappening(battle, until);
    if (!next) break;
    state.t = next.at;
    next.happen();
    // The Max phase begins at this moment: what is left of the step does not pass.
    if (state.stage !== "fight") return;
  }
  state.t = until;

  function nextHappening(b: Battle, end: number): { at: number; happen: () => void } | null {
    let best: { at: number; happen: () => void } | null = null;
    // The first one listed goes first when two come at the same time.
    const due = (at: number, happen: () => void) => {
      if (at <= end && (!best || at < best.at)) best = { at, happen };
    };
    const { t, boss, seats } = b.state;
    const { hidden, values } = b;
    if (!hidden.follows) {
      const round = Math.floor(t / ORB_EVERY_MS);
      if (round > 0 && t < round * ORB_EVERY_MS + ORB_STAYS_MS) due(round * ORB_EVERY_MS + ORB_STAYS_MS, () => seats.forEach((s) => { s.hasOrb = false; }));
      due((round + 1) * ORB_EVERY_MS, () => giveOrb(b, round + 1));
    }
    seats.forEach((seat, i) => {
      if (!seat.move) return;
      if (!hidden.seats[i].hit) due(seat.move.hitsAt, () => landMove(b, i, events));
    });
    seats.forEach((seat, i) => {
      if (seat.move) due(seat.move.endsAt, () => { seat.move = null; goOn(b, i, events); });
    });
    if (hidden.plan && !boss.next) due(hidden.plan.announcedAt, () => announce(b));
    if (boss.next) due(boss.next.hitsAt, () => bossHits(b, events));
    if (!boss.enraged) due(values.times.enraged, () => { boss.enraged = true; events.push({ t: b.state.t, kind: "enraged" }); });
    if (!boss.desperate) due(values.times.desperate, () => { boss.desperate = true; events.push({ t: b.state.t, kind: "desperate" }); });
    due(values.times.limit, () => finish(b, "lost", events));
    return best;
  }
}

function finish(battle: Battle, stage: "won" | "lost", events: BattleEvent[]): void {
  const { state } = battle;
  state.stage = stage;
  state.maxTurn = 0;
  state.maxLeft = 0;
  state.boss.next = null;
  for (const seat of state.seats) {
    seat.move = null;
    seat.hasOrb = false;
  }
  events.push({ t: state.t, kind: stage });
}

// ---------------------------------------------------------------- what players do

const CHOICES: readonly string[] = ["maxAttack", "maxGuard", "maxSpirit"];

/** Actions come from other people's browsers: nothing in them is taken for granted. */
function takeAction(battle: Battle, action: Action, events: BattleEvent[]): void {
  const { state, hidden, values } = battle;
  if (!action || !isWhole(action.seat, 0, state.seats.length - 1)) return;
  const { seat: i } = action;
  const seat = state.seats[i];
  const own = hidden.seats[i];
  const reject = (why: string) => { events.push({ t: state.t, kind: "rejected", seat: i, why }); };

  if (action.do === "fast" && typeof action.hold === "boolean") {
    own.hold = action.hold;
    if (!action.hold || state.stage !== "fight") return;
  }
  if (isOut(seat)) return reject("fainted");

  if (action.do === "maxSwap" || CHOICES.includes(action.do)) {
    if (state.stage !== "max" || !("phase" in action) || action.phase !== state.maxPhase) return reject("phase");
    if (action.do === "maxSwap") {
      if (state.maxTurn !== 0) return reject("no swap now");
      if (!isWhole(action.to, 0, seat.members.length - 1)) return reject("no such Pokémon");
      if (seat.members[action.to].fainted) return reject("fainted");
      if (action.to === seat.active) return;
      seat.active = action.to;
      events.push({ t: state.t, kind: "swap", seat: i, to: action.to });
      return;
    }
    const choice = action.do as Choice;
    if (state.maxTurn === 0 || !("turn" in action) || action.turn !== state.maxTurn || own.choices.length >= state.maxTurn) return reject("turn");
    const member = values.team[i][seat.active];
    if ((choice === "maxGuard" && !member.guard) || (choice === "maxSpirit" && !member.spirit)) return reject("locked");
    own.choices.push(choice);
    seat.chosen = own.choices.length;
    return;
  }

  if (state.stage !== "fight") return reject("phase");
  const why = cannot(battle, action);
  if (why) return reject(why);
  if (!seat.move) return begin(battle, action, events);
  if (action.do === "fast" && action.hold) return;
  if (action.do === "fast" && own.kept && own.kept.do !== "fast") return reject("busy");
  own.kept = action;
}

/** Why this cannot be done now, apart from a move that has not ended. */
function cannot({ state, values }: Battle, action: Action): string | null {
  const seat = state.seats[action.seat];
  const member = values.team[action.seat][seat.active];
  switch (action.do) {
    case "fast":
    case "dodge":
      return null;
    case "charged":
    case "charged2": {
      const move = member[action.do];
      if (!move) return "no such attack";
      return activeMember(state, action.seat).energy >= -move.energy ? null : "energy";
    }
    case "orb":
      return seat.hasOrb ? null : "no orb";
    case "swap":
      if (!isWhole(action.to, 0, seat.members.length - 1)) return "no such Pokémon";
      if (action.to === seat.active) return "already fighting";
      return seat.members[action.to].fainted ? "fainted" : null;
    default:
      return "unknown";
  }
}

/** The Pokémon is free again: the tap that was kept, or the next fast attack while the player holds. */
function goOn(battle: Battle, i: number, events: BattleEvent[]): void {
  const own = battle.hidden.seats[i];
  const { kept } = own;
  own.kept = null;
  if (kept) {
    const why = cannot(battle, kept);
    if (!why) return begin(battle, kept, events);
    events.push({ t: battle.state.t, kind: "rejected", seat: i, why });
  }
  if (own.hold && !isOut(battle.state.seats[i])) begin(battle, { seat: i, t: battle.state.t, do: "fast" }, events);
}

function begin(battle: Battle, action: Action, events: BattleEvent[]): void {
  const { state, hidden, values } = battle;
  const i = action.seat;
  const { t } = state;
  const seat = state.seats[i];
  hidden.seats[i].hit = false;
  const busy = (id: string, kind: "dodge" | "swap", ms: number) => {
    seat.move = { id, kind, startedAt: t, hitsAt: t + ms, endsAt: t + ms };
    hidden.seats[i].hit = true;
  };
  switch (action.do) {
    case "fast":
    case "charged":
    case "charged2": {
      const move = values.team[i][seat.active][action.do]!;
      const member = activeMember(state, i);
      member.energy = Math.min(100, member.energy + move.energy);
      seat.move = { id: move.id, kind: action.do, startedAt: t, hitsAt: t + move.hitsAfterMs, endsAt: t + move.durationMs };
      return;
    }
    case "dodge":
    case "orb": {
      busy("DODGE", "dodge", DODGE_MS);
      const { next } = state.boss;
      if (next && next.target === i && t < next.dodgeUntil && !next.dodged) {
        next.dodged = true;
        seat.dodges++;
      }
      events.push({ t, kind: "dodge", seat: i });
      if (seat.hasOrb) {
        seat.hasOrb = false;
        events.push({ t, kind: "orb", seat: i });
        fillMeter(battle, values.orb, events);
      }
      return;
    }
    case "swap":
      seat.active = action.to;
      busy("SWAP", "swap", SWAP_MS);
      events.push({ t, kind: "swap", seat: i, to: action.to });
  }
}

function landMove(battle: Battle, i: number, events: BattleEvent[]): void {
  const { state, hidden, values } = battle;
  const seat = state.seats[i];
  hidden.seats[i].hit = true;
  const kind = seat.move!.kind as "fast" | "charged" | "charged2";
  const move = values.team[i][seat.active][kind]!;
  hitBoss(battle, i, move.id, move.damage, events);
  if (!isOver(state)) fillMeter(battle, move.meter, events);
}

function hitBoss(battle: Battle, i: number, move: string, damage: number, events: BattleEvent[]): void {
  const { state } = battle;
  state.seats[i].damage += damage;
  state.boss.hp = Math.max(0, state.boss.hp - damage);
  events.push({ t: state.t, kind: "hit", from: i, to: "boss", move, damage });
  // A browser that runs ahead leaves the end of the battle to the room.
  if (state.boss.hp === 0 && !battle.hidden.follows) finish(battle, "won", events);
}

// ---------------------------------------------------------------- what the boss does

function planAttack(battle: Battle, from: number): void {
  const { hidden, values, setup } = battle;
  if (hidden.follows) return;
  const single = seededRandom(setup.seed, KIND_OF_ATTACK, hidden.attacks) < values.singleShare;
  const castsAt = from + values.boss[single ? "single" : "everybody"].delayMs;
  hidden.plan = { single, castsAt, announcedAt: Math.max(from, castsAt - values.announceMs) };
  hidden.attacks++;
}

/** One of those with a shield, if there are any. */
function announce(battle: Battle): void {
  const { state, hidden, values, setup } = battle;
  const plan = hidden.plan!;
  const living = livingSeats(state);
  const shielded = living.filter((i) => activeMember(state, i).shield > 0);
  const among = shielded.length ? shielded : living;
  const attack = values.boss[plan.single ? "single" : "everybody"];
  state.boss.next = {
    id: attack.id,
    target: plan.single ? among[Math.floor(seededRandom(setup.seed, TARGET, hidden.attacks) * among.length)] : null,
    announcedAt: state.t, castsAt: plan.castsAt, dodgeUntil: plan.castsAt + attack.durationMs, hitsAt: plan.castsAt + attack.durationMs, dodged: false,
  };
}

function bossHits(battle: Battle, events: BattleEvent[]): void {
  const { state, hidden, values } = battle;
  const { id, target, dodged } = state.boss.next!;
  const now = state.t;
  state.boss.next = null;
  for (const i of target === null ? livingSeats(state) : [target]) {
    const seat = state.seats[i];
    if (isOut(seat)) continue;
    const member = activeMember(state, i);
    const damage = values.team[i][seat.active].fromBoss[target === null ? "everybody" : dodged ? "dodged" : "single"][state.boss.desperate ? 1 : 0];
    const through = Math.max(0, damage - member.shield);
    member.shield = Math.max(0, member.shield - damage);
    member.hp = Math.max(0, member.hp - through);
    member.energy = Math.min(100, member.energy + Math.ceil(damage / 2));
    events.push({ t: now, kind: "hit", from: "boss", to: i, move: id, damage: through, ...(dodged && { dodged }) });
    if (member.hp === 0) faint(battle, i, events);
  }
  if (hidden.follows) return;
  if (state.seats.every(isOut)) return finish(battle, "lost", events);
  planAttack(battle, now + values.boss[target === null ? "everybody" : "single"].afterMs);
}

function faint(battle: Battle, i: number, events: BattleEvent[]): void {
  const { state, hidden } = battle;
  const seat = state.seats[i];
  const member = activeMember(state, i);
  Object.assign(member, { fainted: true, energy: 0, shield: 0 });
  seat.faints++;
  seat.move = null;
  hidden.seats[i].kept = null;
  events.push({ t: state.t, kind: "faint", seat: i });
  const next = seat.members.findIndex((m) => !m.fainted);
  if (next < 0) {
    seat.hasOrb = false;
    return;
  }
  seat.active = next;
  seat.move = { id: "SWAP", kind: "swap", startedAt: state.t, hitsAt: state.t + FAINT_MS, endsAt: state.t + FAINT_MS };
  hidden.seats[i].hit = true;
  events.push({ t: state.t, kind: "swap", seat: i, to: next });
}

// ---------------------------------------------------------------- orbs, the Max meter and the Max phase

function giveOrb({ state, setup }: Battle, round: number): void {
  const living = livingSeats(state);
  if (living.length) state.seats[living[Math.floor(seededRandom(setup.seed, ORB, round) * living.length)]].hasOrb = true;
}

function fillMeter(battle: Battle, amount: number, events: BattleEvent[]): void {
  const { state, hidden } = battle;
  state.maxMeter = Math.min(100, state.maxMeter + amount);
  if (state.maxMeter < 100 || hidden.follows) return;
  state.stage = "max";
  state.maxMeter = 0;
  state.maxPhase++;
  state.maxTurn = 0;
  state.maxLeft = MAX_ENTRANCE_MS;
  state.boss.next = null;
  state.seats.forEach((seat, i) => {
    seat.move = null;
    Object.assign(hidden.seats[i], { kept: null, choices: [] });
  });
  events.push({ t: state.t, kind: "phase", phase: state.maxPhase });
}

function passMaxTime(battle: Battle, events: BattleEvent[]): void {
  const { state, hidden } = battle;
  state.maxLeft = Math.max(0, state.maxLeft - STEP_MS);
  if (state.maxLeft > 0 || hidden.follows) return;
  if (state.maxTurn > 0) return playTurn(battle, events);
  state.maxTurn = 1;
  state.maxLeft = MAX_TURN_MS;
}

function playTurn(battle: Battle, events: BattleEvent[]): void {
  const { state, hidden, values } = battle;
  const living = livingSeats(state);
  for (const i of living) {
    const { choices } = hidden.seats[i];
    if (choices.length < state.maxTurn) choices.push("maxAttack");
    state.seats[i].chosen = choices.length;
  }
  for (const i of living) {
    const member = values.team[i][state.seats[i].active];
    const choice = hidden.seats[i].choices[state.maxTurn - 1];
    if (choice === "maxGuard") {
      const own = activeMember(state, i);
      const amount = Math.max(0, Math.min(member.guard, member.maxShield - own.shield));
      own.shield += amount;
      events.push({ t: state.t, kind: "shield", from: i, to: i, amount });
    } else if (choice === "maxSpirit") {
      for (const to of living) {
        const healed = activeMember(state, to);
        const amount = Math.min(member.spirit, healed.maxHp - healed.hp);
        healed.hp += amount;
        events.push({ t: state.t, kind: "heal", from: i, to, amount });
      }
    } else {
      hitBoss(battle, i, member.maxAttack.id, member.maxAttack.damage, events);
      if (isOver(state)) return;
    }
  }
  if (state.maxTurn < TURNS) {
    state.maxTurn = (state.maxTurn + 1) as 2 | 3;
    state.maxLeft = MAX_TURN_MS;
    return;
  }
  state.stage = "fight";
  state.maxTurn = 0;
  state.seats.forEach((seat, i) => {
    seat.chosen = 0;
    hidden.seats[i].choices = [];
  });
  planAttack(battle, state.t + values.boss[hidden.plan!.single ? "single" : "everybody"].afterMs);
  // Those who have no Pokémon left cheer.
  const cheers = state.seats.length - living.length;
  if (cheers) fillMeter(battle, CHEER * cheers, events);
  if (state.stage === "fight") state.seats.forEach((_, i) => goOn(battle, i, events));
}
