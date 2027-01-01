/**
 * One room: who sits where, who is ready, and the battle. It knows nothing of sockets and servers: messages come in
 * with the name of a connection, `send` takes them out.
 */
import { Bots, type Ask } from "../../lib/multiplayer/bots";
import { changeBetween } from "../../lib/multiplayer/changes";
import { checkSetup, checkTeam, createBattle, isOut, isOver, loadBattle, saveBattle, step, type Battle, type GameData } from "../../lib/multiplayer/engine";
import { STEP_MS, type Action, type BattleEvent, type BattleSetup, type BattleState, type FromRoom, type Seat, type TeamMember, type ToRoom } from "../../lib/multiplayer/types";
import { cleanAction, cleanName, newId, newSeed } from "./input";

export interface RoomOptions {
  /** Real time between two steps. Shorter only in tests. */
  stepEveryMs: number;
  /** How long a seat waits for the one who lost the connection. */
  awayMs: number;
  /** How long a room stays without people. */
  emptyMs: number;
  /** How long a room without a battle stays when nobody does anything. */
  idleMs: number;
  ask: Ask | null;
}
export const ROOM_OPTIONS: RoomOptions = { stepEveryMs: STEP_MS, awayMs: 60_000, emptyMs: 600_000, idleMs: 1_800_000, ask: null };

/** At most this many steps at once after the server was busy; the rest of the time is lost for the battle. */
const CATCH_UP = 2;
/** A step is late when it comes this part of its time too late: 100 ms. */
const LATE = 1 / 5;
const CLOCK_EVERY_MS = 1000;
const ACTIONS_WAITING = 40;

interface Sitter { seatId: string | null; connection: string | null; awaySince: number; ready: boolean }

/**
 * What a saved room looks like, see RoomRecord, BattleState and Hidden. Count one up whenever that changes: a room of
 * another format, from before or after an update of the server, goes back to the lobby instead of being misread.
 */
export const FORMAT = 2;
/** What another server needs to go on. */
interface RoomRecord { v: number; setup: BattleSetup; sitters: Sitter[]; battle?: object; emptySince: number | null; lastWordAt: number }

/** `to`: the connections that get the same message. */
export type Send = (to: string[], message: string) => void;

const message = (m: FromRoom) => JSON.stringify(m);

/** Takes from a stranger's setup what belongs there. Throws with a sentence for the visitor. */
export function cleanSetup(raw: any, data: GameData): BattleSetup {
  const seats = Array.isArray(raw?.seats) ? raw.seats.slice(0, 20) : [];
  const setup: BattleSetup = {
    kind: raw?.kind, raidMode: raw?.raidMode, weather: raw?.weather, helpers: raw?.helpers ?? 0, seed: raw?.seed || newSeed(),
    boss: { pokemonId: raw?.boss?.pokemonId, fastMove: raw?.boss?.fastMove, chargedMove: raw?.boss?.chargedMove },
    seats: seats.map((s: any): Seat => ({
      name: "", bot: s?.bot === true, team: cleanTeam(s?.team), friendship: s?.friendship ?? 0, mushroom: s?.mushroom === true,
      role: s?.role ?? undefined, adventureEffect: s?.adventureEffect ?? "none",
    })),
  };
  checkSetup(setup, data);
  return setup;
}
const cleanTeam = (raw: any): TeamMember[] => (Array.isArray(raw) ? raw.slice(0, 7) : []).map((m: any) => ({
  pokemonId: m?.pokemonId, stats: m?.stats, fastMove: m?.fastMove, chargedMove: m?.chargedMove,
  secondChargedMove: m?.secondChargedMove ?? null, maxMoves: m?.maxMoves ?? [1, 0, 0],
}));

export class Room {
  private sitters: Sitter[];
  private battle: Battle | null = null;
  private emptySince: number | null;
  /** When somebody has last done something, or a battle has ended. */
  private lastWordAt: number;
  private bots: Bots;
  private waiting: Action[] = [];
  private events: BattleEvent[] = [];
  private nextStepAt = 0;
  private sent: BattleState | null = null;
  private sentAt = 0;
  private handled: number[];
  private acknowledged: number[];
  /** Everybody has pressed "leave". */
  private everybodyLeft = false;
  /** Steps that came too late, or were left out. The server takes them away for its metrics. */
  late = 0;
  private constructor(readonly code: string, private readonly setup: BattleSetup, private readonly data: GameData, private readonly options: RoomOptions, private readonly send: Send, now: number) {
    this.sitters = setup.seats.map(() => ({ seatId: null, connection: null, awaySince: 0, ready: false }));
    this.handled = setup.seats.map(() => 0);
    this.acknowledged = setup.seats.map(() => 0);
    this.emptySince = now;
    this.lastWordAt = now;
    this.bots = new Bots(options.ask);
  }

  static open(code: string, setup: BattleSetup, data: GameData, options: RoomOptions, send: Send, now: number): Room {
    return new Room(code, setup, data, options, send, now);
  }

  /** Goes on with a room that another server has held. Throws when that is not possible. */
  static resume(code: string, record: string, data: GameData, options: RoomOptions, send: Send, now: number): Room {
    const saved: RoomRecord = JSON.parse(record);
    const room = new Room(code, saved.setup, data, options, send, now);
    if (saved.v !== FORMAT) return room.startOver(saved);
    room.sitters = saved.sitters;
    room.emptySince = saved.emptySince;
    room.lastWordAt = saved.lastWordAt;
    if (saved.battle) {
      room.battle = loadBattle(saved.setup, data, JSON.stringify(saved.battle));
      room.nextStepAt = now + options.stepEveryMs;
      room.tellAll();
      room.sendState();
    }
    return room;
  }

  /** The people keep their seats and teams, the battle is gone. */
  private startOver(saved: RoomRecord): Room {
    const clean = cleanSetup(saved.setup, this.data);
    if (clean.seats.length !== saved.sitters?.length) throw new Error("This room cannot be read.");
    clean.seats.forEach((seat, i) => { seat.name = cleanName(saved.setup.seats[i].name); });
    Object.assign(this.setup, clean);
    this.sitters = saved.sitters.map(({ seatId, connection, awaySince }) => ({ seatId, connection, awaySince, ready: false }));
    if (this.people) this.emptySince = null;
    this.tellAll();
    if (saved.battle) this.send(this.connections, message({ type: "error", message: "The server has been updated. This battle cannot go on, but you can start it again." }));
    return this;
  }

  record(): string {
    const { setup, sitters, emptySince, lastWordAt } = this;
    const record: RoomRecord = { v: FORMAT, setup, sitters, emptySince, lastWordAt };
    const text = JSON.stringify(record);
    // The battle is text already.
    return this.battle ? `${text.slice(0, -1)},"battle":${saveBattle(this.battle)}}` : text;
  }

  get playing(): boolean {
    return this.battle !== null && !isOver(this.battle.state);
  }
  get people(): number {
    return this.sitters.filter((s) => s.connection).length;
  }
  /** Everybody has left, and no seat waits for anybody. */
  get abandoned(): boolean {
    return this.sitters.every((s) => !s.seatId);
  }
  get botCount() {
    return this.bots.count;
  }
  get connections(): string[] {
    return this.sitters.flatMap((s) => s.connection ?? []);
  }

  // -------------------------------------------------------------- messages

  /** Throws with a sentence for the visitor. */
  handle(connection: string, m: ToRoom, now: number): void {
    const i = this.sitters.findIndex((s) => s.connection === connection);
    // A page comes back by itself, that is nobody's doing.
    if (m.type !== "rejoin") this.lastWordAt = now;
    if (m.type === "join" || m.type === "rejoin") {
      // Asked twice, or the server has lost the thread for a while: everything again.
      if (i >= 0) return this.tellNew(i);
      return m.type === "join" ? this.join(connection, cleanName(m.name)) : this.rejoin(connection, m.seatId);
    }
    if (i < 0) return;
    const sitter = this.sitters[i];
    switch (m.type) {
      case "leave":
        this.free(i);
        this.left(now);
        this.everybodyLeft = this.abandoned;
        return this.tellAll();
      case "team": {
        if (this.playing) throw new Error("The team cannot be changed during the battle.");
        const team = cleanTeam(m.team);
        checkTeam(team, this.data);
        this.setup.seats[i].team = team;
        sitter.ready = false;
        return this.tellAll();
      }
      case "ready":
        if (this.battle) return;
        sitter.ready = m.ready === true;
        this.tellAll();
        return this.startWhenReady(now);
      case "action": {
        if (!this.playing) return;
        this.handled[i]++;
        const action = cleanAction(m.action, i);
        if (action && this.waiting.filter((a) => a.seat === i).length < ACTIONS_WAITING) this.waiting.push(action);
        return;
      }
      case "again":
        // Somebody else may have asked for it a moment earlier.
        if (!this.battle || this.playing) return;
        this.bots.stop();
        this.battle = null;
        this.sent = null;
        if (m.newSeed) this.setup.seed = newSeed();
        this.sitters.forEach((s, j) => { s.ready = j === i; });
        this.tellAll();
        return this.startWhenReady(now);
    }
  }

  private join(connection: string, name: string): void {
    const free = this.sitters.map((_, j) => j).filter((j) => !this.sitters[j].seatId);
    if (!free.length) throw new Error("The room is full.");
    // Seats meant for people go first; `bot` says so as long as nobody has sat there.
    const i = free.find((j) => !this.setup.seats[j].bot) ?? free[0];
    this.sitters[i] = { seatId: newId(), connection, awaySince: 0, ready: false };
    this.setup.seats[i].name = name || `Player ${i + 1}`;
    this.sat(i);
  }

  private rejoin(connection: string, seatId: string): void {
    const i = typeof seatId === "string" && seatId ? this.sitters.findIndex((s) => s.seatId === seatId) : -1;
    if (i < 0) throw new Error("Your seat is not there any more.");
    const before = this.sitters[i].connection;
    this.sitters[i].connection = connection;
    if (before) this.send([before], message({ type: "error", message: "You have opened this battle somewhere else." }));
    this.sat(i);
  }

  private sat(i: number): void {
    this.setup.seats[i].bot = false;
    this.emptySince = null;
    this.everybodyLeft = false;
    this.tellAll();
    this.tellNew(i, false);
  }
  /** Everything for one who knows nothing, or not enough. */
  private tellNew(i: number, seat = true): void {
    if (seat) this.tell(i);
    // With the whole state the browser begins to count its actions again.
    this.handled[i] = this.acknowledged[i] = 0;
    if (this.sent) this.send([this.sitters[i].connection!], message({ type: "state", state: this.sent, events: [] }));
  }
  /** Messages to them may have been lost. */
  tellAgain(connections: string[]): void {
    this.sitters.forEach((s, i) => { if (s.connection && connections.includes(s.connection)) this.tellNew(i); });
  }

  /** The connection is lost. A bot plays on, the seat waits. */
  gone(connection: string, now: number): void {
    const i = this.sitters.findIndex((s) => s.connection === connection);
    if (i < 0) return;
    Object.assign(this.sitters[i], { connection: null, awaySince: now });
    this.letGo(i);
    this.left(now);
    this.tellAll();
  }

  private free(i: number): void {
    this.sitters[i] = { seatId: null, connection: null, awaySince: 0, ready: false };
    this.setup.seats[i].name = "";
    this.letGo(i);
  }

  /** What the player was still doing ends; a bot goes on with the seat. */
  private letGo(i: number): void {
    this.setup.seats[i].bot = true;
    this.waiting = this.waiting.filter((a) => a.seat !== i);
    if (this.playing) this.waiting.push({ seat: i, t: this.battle!.state.t, do: "fast", hold: false });
  }

  private left(now: number): void {
    if (!this.people) this.emptySince = now;
    this.startWhenReady(now);
  }

  // -------------------------------------------------------------- the battle

  private startWhenReady(now: number): void {
    if (this.battle || !this.people || this.sitters.some((s) => s.connection && !s.ready)) return;
    this.battle = createBattle(this.setup, this.data);
    this.setup.seats.forEach((seat, i) => { seat.bot = !this.sitters[i].connection; });
    this.bots = new Bots(this.options.ask);
    this.waiting = [];
    this.events = [];
    this.handled.fill(0);
    this.acknowledged.fill(0);
    this.nextStepAt = now + this.options.stepEveryMs;
    this.tellAll();
    this.sendState();
    this.sentAt = now;
  }

  /** False when the room has ended. `seatsWait`: nobody can come back at the moment, so the time for that stands still. */
  tick(now: number, seatsWait = false): boolean {
    if (this.everybodyLeft) return false;
    if (!this.playing && now - this.lastWordAt >= this.options.idleMs) return false;
    for (const [i, s] of this.sitters.entries()) {
      if (seatsWait && s.seatId && !s.connection) s.awaySince = now;
      if (s.seatId && !s.connection && now - s.awaySince >= this.options.awayMs) {
        this.free(i);
        this.tellAll();
      }
    }
    if (this.emptySince !== null) {
      if (now - this.emptySince >= this.options.emptyMs) return false;
      // Nobody is coming back to his seat: the battle stands still until somebody joins.
      if (now - this.emptySince >= this.options.awayMs) {
        this.nextStepAt = now + this.options.stepEveryMs;
        return true;
      }
    }
    for (let steps = 0; this.playing && now >= this.nextStepAt; steps++) {
      if (steps === CATCH_UP) {
        this.nextStepAt = now + this.options.stepEveryMs;
        this.late++;
        break;
      }
      if (now - this.nextStepAt >= this.options.stepEveryMs * LATE) this.late++;
      this.nextStepAt += this.options.stepEveryMs;
      this.stepOnce(now);
    }
    return true;
  }

  private stepOnce(now: number): void {
    const battle = this.battle!;
    const bots = this.setup.seats.map((_, i) => i).filter((i) => !this.sitters[i].connection);
    const actions = [...this.waiting, ...this.bots.actions(battle, bots, this.events)];
    this.waiting = [];
    const after = step(battle, actions);
    this.battle = after.battle;
    this.events = after.events;
    this.sendChange(now);
    if (isOver(after.state)) {
      this.lastWordAt = now;
      this.bots.stop();
      this.tellAll();
    }
  }

  // -------------------------------------------------------------- telling the people

  private tell(i: number): void {
    const { connection, seatId } = this.sitters[i];
    if (!connection || !seatId) return;
    const over = this.battle !== null && !this.playing;
    const setup = over ? this.setup : { ...this.setup, seed: 0 };
    this.send([connection], message({ type: "room", room: this.code, you: i, seatId, setup, ready: this.sitters.map((s) => s.ready), playing: this.playing }));
  }
  private tellAll(): void {
    this.sitters.forEach((_, i) => this.tell(i));
  }

  private sendState(): void {
    this.sent = this.battle!.state;
    this.send(this.connections, message({ type: "state", state: this.sent, events: [] }));
  }

  private sendChange(now: number): void {
    const { state } = this.battle!;
    const { t, maxLeft, ...rest } = changeBetween(this.sent, state) ?? {};
    const quiet = !Object.keys(rest).length && now - this.sentAt < CLOCK_EVERY_MS;
    const events = this.events.filter((e) => e.kind !== "rejected");
    const change = { t: state.t, ...(maxLeft === undefined ? {} : { maxLeft }), ...rest };
    const others: string[] = [];
    this.sitters.forEach((s, i) => {
      if (!s.connection) return;
      const rejected = this.events.filter((e) => e.kind === "rejected" && e.seat === i);
      if (!rejected.length && this.handled[i] === this.acknowledged[i]) return others.push(s.connection);
      this.acknowledged[i] = this.handled[i];
      this.send([s.connection], message({ type: "change", change: quiet ? {} : change, events: [...events, ...rejected], ackOf: this.handled[i] }));
    });
    if (quiet && !events.length) return;
    if (others.length) this.send(others, message({ type: "change", change, events }));
    this.sent = state;
    this.sentAt = now;
  }
}
