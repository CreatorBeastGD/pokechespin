/**
 * One battle of the Pokebattler server as a film: from the battle log of its answer to what is on the
 * field at any moment. Nothing is simulated here. What the log does not say is `null` or left out.
 *
 * What the rows of the log say:
 *
 *   an attack         `currentTime` is when it lands, `damageTime` how long before that it began and
 *                     `combatTime` how long it takes. `energy` is what the attacker has afterwards.
 *   REVIVE            this Pokémon has fainted. The next one is in after `combatTime`. From the boss:
 *                     the boss is beaten.
 *   REJOIN            the whole team has fainted. It is back with full HP after `combatTime`.
 *   PARTY_SWAP        the attacker is the Pokémon that comes in.
 *   DODGE             the boss's next attack does less, which its `dodgePercent` shows. Max battles only have the latter.
 *   PARTY_POWER       the next charged attack is stronger.
 *   phase > 0         a Max phase: its rows count from 0, while the clock of the battle stands still.
 *                     Only PARTY_SWAP keeps the time of the battle.
 *   DYNAMAX_START     once per trainer. DYNAMAX_END ends the phase.
 *   DYNAMAX_ORB       this trainer has taken a Max orb.
 *   MAX_SHIELD, _HEAL one row per trainer who gets it, `shield` and `heal` are the HP they get.
 *   *_ENRAGE, ...     the boss changes. One row for every trainer.
 *   dynamaxEnergy     the Max Meter after the row, for all trainers together.
 *
 * Zero, false and empty are left out by the server.
 */
import { RAID_TIERS, isMega } from "./mapping";
import { MAX_TIERS } from "./max";

type Combatant = { type?: string; index?: number; group?: number };

export type LogRow = {
  attacker?: Combatant;
  defender?: Combatant;
  attackMove?: string;
  currentTime?: number;
  combatTime?: number;
  damageTime?: number;
  damage?: number;
  energy?: number;
  dynamaxEnergy?: number;
  dodgePercent?: number;
  criticalHit?: boolean;
  heal?: number;
  shield?: number;
  phase?: number;
};

type RequestPokemon = { pokemonId: string; move1?: string; move2?: string; move3?: string; maxShieldLevel?: number };
type RequestTrainer = { attackers: RequestPokemon[]; adventureEffects?: string[] };
type FightRequest = RequestTrainer & {
  assistants?: RequestTrainer[];
  superMegaLobby?: { trainers?: number };
  defenders: (RequestPokemon & { boss?: string })[];
};

/** A battle that the server has played: what was asked, and its answer. */
export type PlayedBattle = {
  request: unknown;
  result: {
    combatResult?: LogRow[];
    combatants?: { combatantInfo?: Combatant; startHp?: number; endHp?: number; maxHp?: number }[];
  };
  /** The place on the page of each place in the log, when they differ. */
  places?: number[];
  /** Full HP by trainer and place, for the Pokémon whose HP the answer does not tell. */
  hp?: number[][];
};

export type ReplayPokemon = {
  pokemonId: string;
  hp: number | null;
  /** HP of the shield it comes in with. */
  shield: number;
  fastMove: string;
  chargedMoves: string[];
};

export type AttackKind = "fast" | "charged" | "max" | "guard" | "spirit";

/** An attack of a trainer. All times are on the clock of the film. */
export type Attack = {
  start: number;
  /** When it lands. */
  at: number;
  end: number;
  slot: number;
  kind: AttackKind;
  move: string;
  damage: number;
  /** With Party Power. */
  powered: boolean;
  shield?: number;
  /** Max Spirit: the HP each trainer gets. */
  heals?: { trainer: number; hp: number }[];
};

export type BossHit = {
  trainer: number;
  slot: number;
  /** HP lost. */
  damage: number;
  dodged: boolean;
  /** What the shield took. `null`: all of it, and the log does not say how much that was. */
  absorbed: number | null;
};

export type BossAttack = {
  start: number;
  at: number;
  end: number;
  move: string;
  charged: boolean;
  /** Max battles: on everybody or on one trainer. */
  target: "all" | "one" | null;
  hits: BossHit[];
};

export type ReplayEvent = {
  at: number;
  kind: "faint" | "relobby" | "back" | "swap" | "orb" | "cheer" | "party-power" | "phase" | "enraged" | "stronger" | "subdued" | "won" | "lost";
  trainer?: number;
  slot?: number;
};

export type MaxPhase = { number: number; start: number; end: number };

export type TrainerStatus = "fighting" | "fainted" | "relobby" | "cheering" | "out";

export type TrainerMoment = {
  status: TrainerStatus;
  /** The Pokémon on the field, or the last one that was. */
  slot: number;
  /** When the next Pokémon is in, for "fainted" and "relobby". */
  backAt: number | null;
  /** HP now, by place. */
  hp: (number | null)[];
  fainted: boolean[];
  energy: number;
  shield: number;
  partyPower: boolean;
  /** Damage to the boss so far. */
  damage: number;
  attack: Attack | null;
  /** The newest attack that has landed. */
  landed: Attack | null;
  dodging: boolean;
};

export type Moment = {
  time: number;
  /** Seconds of the battle that are left, in milliseconds. It stands still in a Max phase. */
  remaining: number;
  boss: { hp: number; attack: BossAttack | null; landed: BossAttack | null; state: "normal" | "enraged" | "stronger" };
  meter: number;
  phase: MaxPhase | null;
  trainers: TrainerMoment[];
  /** How many of `events` have happened. */
  events: number;
};

export type Replay = {
  kind: "raid" | "max";
  boss: { pokemonId: string; hp: number };
  trainers: ReplayPokemon[][];
  limitMs: number;
  duration: number;
  ending: "won" | "time" | "fainted";
  phases: MaxPhase[];
  events: ReplayEvent[];
  bossAttacks: BossAttack[];
  attacks: Attack[][];
  at(time: number): Moment;
};

/** A value that changes at known times. */
class Track<T> {
  private times: number[] = [0];
  private values: T[];
  constructor(first: T) {
    this.values = [first];
  }
  get last(): T {
    return this.values[this.values.length - 1];
  }
  set(time: number, value: T): void {
    const newest = this.times[this.times.length - 1];
    if (time <= newest) {
      this.values[this.values.length - 1] = value;
    } else if (value !== this.last) {
      this.times.push(time);
      this.values.push(value);
    }
  }
  at(time: number): T {
    return this.values[Math.max(0, newestBefore(this.times, time, (t) => t))];
  }
}

/** Place of the newest entry that is not after `time`, or -1. */
function newestBefore<T>(list: T[], time: number, timeOf: (entry: T) => number): number {
  let [low, high] = [0, list.length];
  while (low < high) {
    const middle = (low + high) >> 1;
    if (timeOf(list[middle]) <= time) low = middle + 1;
    else high = middle;
  }
  return low - 1;
}

const isBoss = (c?: Combatant) => c?.type === "COMBATANT_DEFENDER";
const LIMITS = new Map([...Object.values(RAID_TIERS), ...Object.values(MAX_TIERS)].map((t) => [t.tier, t.seconds * 1000]));
/** How long before a hit its dodge is shown. */
const DODGE_MS = 350;
const BOSS_STATES: Record<string, { event: ReplayEvent["kind"]; state: Moment["boss"]["state"] }> = {
  SHADOW_ENRAGE: { event: "enraged", state: "enraged" },
  SHADOW_SUPPRESS: { event: "subdued", state: "normal" },
  DYNAMAX_ENRAGE: { event: "enraged", state: "enraged" },
  DYNAMAX_ENRAGE_BOOST: { event: "stronger", state: "stronger" },
};

/** Zamazenta comes in with one Max Guard already up. The log has no row for it. */
const guardAtStart = ({ pokemonId, maxShieldLevel = 0 }: RequestPokemon): number =>
  pokemonId.startsWith("ZAMAZENTA_CROWNED_SHIELD") ? 20 * maxShieldLevel : 0;

const kindOf = (move: string, inPhase: boolean): AttackKind =>
  move.startsWith("MAX_SHIELD") ? "guard" : move.startsWith("MAX_HEAL") ? "spirit" : inPhase ? "max" : move.endsWith("_FAST") ? "fast" : "charged";

/** A row on the clock of the film. */
type Line = { row: LogRow; move: string; start: number; at: number; end: number; fromBoss: boolean; trainer: number; index: number };

/** One clock for the whole battle: every Max phase is put in where the battle stood still for it. */
function onOneClock(rows: LogRow[]): { lines: Line[]; phases: MaxPhase[]; frozen: number } {
  const lines: Line[] = [];
  const phases: MaxPhase[] = [];
  let [battle, frozen, phaseStart, from] = [0, 0, -1, 0];
  let length = 0;
  for (const row of rows) {
    const move = row.attackMove ?? "";
    const time = row.currentTime ?? 0;
    const swap = move === "PARTY_SWAP";
    if (row.phase && phaseStart < 0) {
      if (swap) battle = Math.max(battle, time);
      phaseStart = battle + frozen;
      length = 0;
    } else if (!row.phase && phaseStart >= 0) {
      frozen += length;
      phases.push({ number: phases.length + 1, start: phaseStart, end: phaseStart + length });
      from = battle;
      phaseStart = -1;
    }
    let at: number;
    if (row.phase) {
      at = phaseStart + (swap ? 0 : time);
      if (!swap) length = Math.max(length, time);
    } else {
      battle = Math.max(battle, time);
      at = Math.max(from, time) + frozen;
    }
    const start = Math.max(at - (row.damageTime ?? 0), row.phase ? phaseStart : from + frozen);
    const fromBoss = isBoss(row.attacker);
    const who = fromBoss ? row.defender : row.attacker;
    lines.push({ row, move, start, at, end: Math.max(at, start + (row.combatTime ?? 0)), fromBoss, trainer: who?.group ?? 0, index: who?.index ?? 0 });
  }
  if (phaseStart >= 0) {
    frozen += length;
    phases.push({ number: phases.length + 1, start: phaseStart, end: phaseStart + length });
  }
  // The server writes some rows up to two seconds late. Rows of the same moment keep their order.
  return { lines: lines.sort((a, b) => a.at - b.at), phases, frozen };
}

export function buildReplay({ request, result, places, hp: givenHp }: PlayedBattle): Replay {
  const fight = request as FightRequest;
  const tier = fight.defenders[0].boss ?? "";
  const kind = tier.endsWith("_MAX") ? "max" : "raid";
  const { lines, phases, frozen } = onOneClock(result.combatResult ?? []);
  if (!lines.length) throw new Error("This answer has no battle log.");

  const lastAt = lines[lines.length - 1].at;

  const seats: RequestTrainer[] = [fight, ...(fight.assistants ?? [])];
  while (seats.length < (fight.superMegaLobby?.trainers ?? 1)) seats.push(fight);
  /** The team in the order of the log: in a Super Mega Raid the server puts the Megas last. */
  const inLogOrder = ({ attackers }: RequestTrainer) =>
    fight.superMegaLobby ? [...attackers.filter((p) => !isMega(p.pokemonId)), ...attackers.filter((p) => isMega(p.pokemonId))] : attackers;
  const place = (index: number) => places?.[index] ?? index;
  const bodies = result.combatants ?? [];
  /** The answer tells the full HP of the first trainer's Pokémon; the same Pokémon has the same HP elsewhere. */
  const knownHp = new Map<string, number>();
  for (const { combatantInfo: c, maxHp } of bodies) {
    const pokemon = isBoss(c) ? undefined : inLogOrder(fight)[c?.index ?? 0];
    if (pokemon && maxHp) knownHp.set(JSON.stringify(pokemon), maxHp);
  }
  const trainers = seats.map((seat, trainer) => {
    const team: ReplayPokemon[] = [];
    inLogOrder(seat).forEach((p, index) => {
      team[place(index)] = {
        pokemonId: p.pokemonId,
        hp: knownHp.get(JSON.stringify(p)) ?? givenHp?.[trainer]?.[place(index)] ?? null,
        fastMove: p.move1 ?? "",
        chargedMoves: [p.move2, p.move3].filter((m): m is string => Boolean(m)),
        shield: kind === "max" ? guardAtStart(p) : 0,
      };
    });
    return team;
  });

  const bossBodies = bodies.filter((c) => isBoss(c.combatantInfo));
  const bossHp = bossBodies[0]?.maxHp ?? 0;
  const events: ReplayEvent[] = [];
  const attacks: Attack[][] = trainers.map(() => []);
  const bossAttacks: BossAttack[] = [];
  const bossHpTrack = new Track(bossHp);
  const bossState = new Track<Moment["boss"]["state"]>("normal");
  const meter = new Track(0);

  const fields = trainers.map((team) => ({
    slot: new Track(place(0)),
    status: new Track<{ status: TrainerStatus; backAt: number | null }>({ status: "fighting", backAt: null }),
    hp: team.map((p) => new Track(p.hp)),
    fainted: team.map(() => new Track(false)),
    energy: team.map(() => new Track(0)),
    shield: team.map((p) => new Track(p.shield)),
    partyPower: new Track(false),
    damage: new Track(0),
    /** Hits before this moment find nobody. */
    inAt: 0,
    /** Places used since the last relobby. */
    used: new Set<number>([place(0)]),
    /** What a place past the end of the team stands for, until the next relobby. */
    extra: new Map<number, number>(),
    lastSeen: 0,
  }));
  const mine: Line[][] = trainers.map(() => []);
  for (const line of lines) if (mine[line.trainer] && !(line.fromBoss && line.move === "REVIVE")) mine[line.trainer].push(line);
  const position = trainers.map(() => 0);

  /** Lobby trainers of a Super Mega Raid can have places past the end of their team: the ones not used yet, in order. */
  const slotOf = (trainer: number, index: number): number => {
    const { used, extra } = fields[trainer];
    const size = trainers[trainer].length;
    if (index < size) return place(index);
    if (!extra.has(index)) extra.set(index, place([...trainers[trainer].keys()].find((i) => !used.has(place(i))) ?? size - 1));
    return extra.get(index) as number;
  };
  const enter = (trainer: number, slot: number, at: number) => {
    fields[trainer].slot.set(at, slot);
    fields[trainer].used.add(slot);
    fields[trainer].status.set(at, { status: "fighting", backAt: null });
  };
  /** The Pokémon after one that has fainted: the one the log shows next, else the next in the team. */
  const following = (trainer: number): number | null => {
    const field = fields[trainer];
    const next = mine[trainer][position[trainer]];
    const named = next && !["PARTY_SWAP", "REVIVE", "REJOIN"].includes(next.move) ? slotOf(trainer, next.index) : null;
    if (named !== null && !field.fainted[named].last) return named;
    const size = trainers[trainer].length;
    for (let step = 1; step < size; step++) {
      const slot = (field.slot.last + step) % size;
      if (!field.fainted[slot].last) return slot;
    }
    return null;
  };

  // A hit that a shield takes whole is in the log without its size, except for the first trainer. The
  // same attack on the same Pokémon has the same size elsewhere in this log.
  const strongerFrom = lines.find((l) => l.move === "DYNAMAX_ENRAGE_BOOST")?.at ?? Infinity;
  const sizeKey = (line: Line) =>
    `${line.move} ${line.start >= strongerFrom} ${JSON.stringify(inLogOrder(seats[line.trainer])[line.index])} ${seats[line.trainer].adventureEffects ?? ""}`;
  const sizes = new Map<string, number>();
  for (const line of lines) {
    if (seats[line.trainer] && line.fromBoss && line.row.damage && !line.row.dodgePercent && !line.row.criticalHit) sizes.set(sizeKey(line), line.row.damage);
  }
  const faints = new Set(lines.filter((l) => l.move === "REVIVE" && !l.fromBoss).map((l) => `${l.trainer}/${l.at}`));

  const dealt = lines.reduce((sum, l) => sum + (l.fromBoss ? 0 : l.row.damage ?? 0), 0);
  // The log has no row for the HP a Super Mega boss loses at once when it is subdued. The answer has the HP it ended with.
  let lostWhenSubdued = lines.some((l) => l.move === "SHADOW_SUPPRESS") ? bossHp - dealt - (bossBodies[bossBodies.length - 1]?.endHp ?? 0) : 0;
  let bossLeft = bossHp;
  let enragedAt = -1;
  let won = false;
  let phasesOver = 0;

  for (const line of lines) {
    const { row, move, at, trainer } = line;
    // The meter is empty again when a Max phase is over.
    while (phasesOver < phases.length && !row.phase && at >= phases[phasesOver].end) meter.set(phases[phasesOver++].end, 0);
    if (line.fromBoss && move === "REVIVE") {
      won = true;
      bossHpTrack.set(at, 0);
      events.push({ at, kind: "won" });
      continue;
    }
    const field = fields[trainer];
    if (!field) continue;
    position[trainer]++;
    const damage = row.damage ?? 0;

    if (!line.fromBoss && move === "REVIVE") {
      const slot = field.slot.last;
      field.hp[slot].set(at, 0);
      field.fainted[slot].set(at, true);
      field.energy[slot].set(at, 0);
      field.shield[slot].set(at, 0);
      events.push({ at, kind: "faint", trainer, slot });
      field.inAt = line.end;
      field.status.set(at, { status: "fainted", backAt: line.end });
      if (mine[trainer][position[trainer]]?.move === "REJOIN") continue;
      const next = following(trainer);
      if (next !== null) {
        enter(trainer, next, line.end);
      } else {
        const cheers = kind === "max" && lastAt > at;
        field.status.set(line.end, { status: cheers ? "cheering" : "out", backAt: null });
        if (cheers) events.push({ at: line.end, kind: "cheer", trainer });
      }
      continue;
    }
    if (move === "REJOIN") {
      events.push({ at, kind: "relobby", trainer });
      field.status.set(at, { status: "relobby", backAt: line.end });
      field.inAt = line.end;
      field.used.clear();
      field.extra.clear();
      trainers[trainer].forEach((p, slot) => {
        field.hp[slot].set(line.end, p.hp);
        field.fainted[slot].set(line.end, false);
        field.energy[slot].set(line.end, 0);
        field.shield[slot].set(line.end, p.shield);
      });
      enter(trainer, following(trainer) ?? place(0), line.end);
      events.push({ at: line.end, kind: "back", trainer });
      continue;
    }
    if (move === "PARTY_SWAP") {
      const slot = slotOf(trainer, line.index);
      if (slot !== field.slot.last) events.push({ at, kind: "swap", trainer, slot });
      enter(trainer, slot, at);
      continue;
    }

    // A Super Mega boss that enrages brings the Mega of every trainer in. The log has no row for that swap.
    const slot = slotOf(trainer, line.index);
    if (slot !== field.slot.last && at >= field.inAt) {
      const since = field.lastSeen <= enragedAt && enragedAt <= line.start ? enragedAt : line.fromBoss ? at : line.start;
      events.push({ at: since, kind: "swap", trainer, slot });
      enter(trainer, slot, since);
    }
    field.lastSeen = at;

    if (!line.fromBoss) {
      const team = trainers[trainer];
      // The times of the log are a few milliseconds apart: nobody begins before they are in.
      const start = Math.max(line.start, Math.min(at, field.inAt));
      if (row.energy !== undefined || damage) {
        // A charged attack costs its energy when it begins.
        const charged = !row.phase && kindOf(move, false) === "charged" && damage > 0;
        field.energy[slot].set(charged ? start : at, row.energy ?? 0);
      }
      if (move === "PARTY_POWER") {
        field.partyPower.set(at, true);
        events.push({ at, kind: "party-power", trainer });
      } else if (move === "DYNAMAX_ORB") {
        events.push({ at, kind: "orb", trainer, slot });
      } else if (move.startsWith("MAX_HEAL")) {
        const to = row.defender?.group ?? 0;
        const target = fields[to];
        const newest = attacks[trainer][attacks[trainer].length - 1];
        const cast = newest?.kind === "spirit" && newest.at === at ? newest : null;
        if (cast) cast.heals?.push({ trainer: to, hp: row.heal ?? 0 });
        else attacks[trainer].push({ start, at, end: line.end, slot, kind: "spirit", move, damage: 0, powered: false, heals: [{ trainer: to, hp: row.heal ?? 0 }] });
        const healed = target && slotOf(to, row.defender?.index ?? 0);
        if (target && target.hp[healed].last !== null) target.hp[healed].set(at, (target.hp[healed].last ?? 0) + (row.heal ?? 0));
      } else if (move.startsWith("MAX_SHIELD")) {
        field.shield[slot].set(at, field.shield[slot].last + (row.shield ?? 0));
        attacks[trainer].push({ start, at, end: line.end, slot, kind: "guard", move, damage: 0, powered: false, shield: row.shield ?? 0 });
      } else if (damage && team[slot]) {
        const attack = kindOf(move, Boolean(row.phase));
        const powered = attack === "charged" && field.partyPower.last;
        if (powered) field.partyPower.set(at, false);
        attacks[trainer].push({ start, at, end: line.end, slot, kind: attack, move, damage, powered });
        field.damage.set(at, field.damage.last + damage);
        bossLeft -= damage;
        bossHpTrack.set(at, Math.max(0, bossLeft));
      }
      // Rows that the server wrote late must not turn the meter back.
      if (!row.phase && kind === "max" && (damage || move === "DYNAMAX_ORB")) meter.set(at, Math.max(meter.last, row.dynamaxEnergy ?? 0));
      continue;
    }

    const change = BOSS_STATES[move];
    if (change && bossState.last !== change.state) {
      bossState.set(at, change.state);
      if (change.state === "enraged") enragedAt = at;
      if (move === "SHADOW_SUPPRESS" && lostWhenSubdued > 0) {
        bossLeft -= lostWhenSubdued;
        lostWhenSubdued = 0;
        bossHpTrack.set(at, Math.max(0, bossLeft));
      }
      events.push({ at, kind: change.event });
    }
    const missed = at < field.inAt && (trainer === 0 || !damage);
    const shield = field.shield[slot].last;
    const whole = !damage && !missed && shield > 0 && !row.criticalHit ? (sizes.get(sizeKey(line)) ?? null) : 0;
    const size = damage || whole || 0;
    const absorbed = whole === null ? null : row.criticalHit || missed ? 0 : Math.min(shield, size);
    const lost = missed || whole === null ? 0 : size - (absorbed ?? 0);
    if (absorbed) field.shield[slot].set(at, shield - absorbed);
    const left = field.hp[slot].last;
    // Only a REVIVE row means that a Pokémon has fainted. The last moment of a battle has just one of them.
    if (lost && left !== null) field.hp[slot].set(at, Math.max(at === lastAt || faints.has(`${trainer}/${at}`) ? 0 : 1, left - lost));
    if (at === lastAt && left !== null && lost >= left && !field.fainted[slot].last) {
      field.fainted[slot].set(at, true);
      field.status.set(at, { status: "fainted", backAt: null });
    }
    if (change) continue;
    let attack = bossAttacks[bossAttacks.length - 1];
    if (!attack || attack.at !== at || attack.move !== move) {
      attack = { start: line.start, at, end: line.end, move, charged: kind === "max" || !move.endsWith("_FAST"), target: null, hits: [] };
      bossAttacks.push(attack);
    }
    if (!missed) attack.hits.push({ trainer, slot, damage: lost, dodged: Boolean(row.dodgePercent), absorbed });
  }

  for (const phase of phases) events.push({ at: phase.start, kind: "phase" });
  if (kind === "max") {
    const { move1, move2 } = fight.defenders[0];
    for (const a of bossAttacks) a.target = a.hits.length > 1 || (a.move === move1 && move1 !== move2) ? "all" : "one";
  }
  const limitMs = LIMITS.get(tier) ?? 0;
  const over = kind === "max" ? fields.every((f) => f.status.last.status !== "fighting") : fields[0].status.last.status === "out";
  const ending = won ? "won" : over ? "fainted" : "time";
  const duration = ending === "time" ? Math.max(lastAt, limitMs + frozen) : lastAt;
  if (!won) events.push({ at: duration, kind: "lost" });
  events.sort((a, b) => a.at - b.at);

  const running = <T extends { start: number; at: number; end: number }>(list: T[], time: number): T | null => {
    const found = list[newestBefore(list, time, (a) => a.start)];
    return found && time < found.end ? found : null;
  };
  const landed = <T extends { at: number }>(list: T[], time: number): T | null => list[newestBefore(list, time, (a) => a.at)] ?? null;

  return {
    kind,
    boss: { pokemonId: fight.defenders[0].pokemonId, hp: bossHp },
    trainers,
    limitMs,
    duration,
    ending,
    phases,
    events,
    bossAttacks,
    attacks,
    at(asked) {
      const time = Math.min(duration, Math.max(0, asked));
      const phase = phases.find((p) => time >= p.start && time < p.end) ?? null;
      const hit = running(bossAttacks, time);
      const stood = phases.reduce((sum, p) => sum + Math.max(0, Math.min(time, p.end) - p.start), 0);
      return {
        time,
        remaining: Math.max(0, limitMs - (time - stood)),
        boss: { hp: bossHpTrack.at(time), attack: hit, landed: landed(bossAttacks, time), state: bossState.at(time) },
        meter: phase ? 100 : meter.at(time),
        phase,
        events: newestBefore(events, time, (e) => e.at) + 1,
        trainers: fields.map((field, i) => {
          const slot = field.slot.at(time);
          const { status, backAt } = field.status.at(time);
          const attack = running(attacks[i], time);
          return {
            status,
            slot,
            backAt,
            hp: field.hp.map((track) => track.at(time)),
            fainted: field.fainted.map((track) => track.at(time)),
            energy: field.energy[slot].at(time),
            shield: field.shield[slot].at(time),
            partyPower: field.partyPower.at(time),
            damage: field.damage.at(time),
            attack: status === "fighting" ? attack : null,
            landed: landed(attacks[i], time),
            dodging: Boolean(hit && hit.at > time && hit.at - time <= DODGE_MS && hit.hits.some((h) => h.trainer === i && h.dodged)),
          };
        }),
      };
    },
  };
}
