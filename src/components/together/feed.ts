/**
 * Between the room and the picture. The room tells what changes. In between, and for what the visitor has
 * just done, the same engine runs here as a forecast. With the next message the forecast begins again from
 * what the room says: the room is always right.
 */
import { applyChange } from "../../../lib/multiplayer/changes";
import { createBattle, followState, step, take, type GameData } from "../../../lib/multiplayer/engine";
import { STEP_MS, type Action, type BattleEvent, type BattleSetup, type BattleState, type Change } from "../../../lib/multiplayer/types";

/** Plays on from a state of the room, each action at its time, until the time `until`. */
export type Forecast = (from: BattleState, actions: Action[], until: number) => { state: BattleState; events: BattleEvent[] };

export function makeForecast(setup: BattleSetup, data: GameData): Forecast {
  const fresh = createBattle(setup, data);
  return (from, actions, until) => {
    let battle = followState(fresh, from);
    const events: BattleEvent[] = [];
    let waiting = actions;
    /** What belongs to the turn that begins now. */
    const due = () => {
      const now = waiting.filter((a) => !inPhase(a) && a.t <= battle.state.t);
      waiting = waiting.filter((a) => !now.includes(a));
      return now;
    };
    while (battle.state.t + STEP_MS <= until && runs(battle.state)) {
      const answer = step(battle, due());
      battle = answer.battle;
      events.push(...answer.events);
    }
    // The turn that is going on: a tap shows at once, the rest when its time has passed.
    const now = due();
    if (now.length && runs(battle.state)) {
      const answer = take(battle, now);
      battle = answer.battle;
      events.push(...answer.events);
    }
    return { state: battle.state, events };
  };
}

/** `at` is when it is shown, on the clock of the page. */
export type ShownEvent = { event: BattleEvent; at: number; id: number };

export type Look = {
  state: BattleState;
  /** The clock of the battle now, between two messages too. */
  t: number;
  /** What has happened in the last seconds. */
  events: ShownEvent[];
  /** How many turns of this Max phase the visitor has chosen, counted as soon as it is done. */
  chosen: number;
  /** In a Max phase: how long its entrance or turn still lasts, in ms. */
  left: number;
};

/** Without news from the room the clock does not go further than this. */
export const HORIZON_MS = 1500;
/** An action that the room has not answered by then is lost. */
const PENDING_MS = 2000;
/** A forecast event and the room's own can be this far apart and still be the same. */
const SAME_MS = 700;
const KEEP_MS = 4000;

export const inPhase = (action: Action): action is Extract<Action, { phase: number }> => "phase" in action;
const runs = (state: BattleState) => state.stage === "fight" || state.stage === "countdown";

/** Only what the visitor does is shown ahead of the room. */
const mine = (event: BattleEvent, you: number): boolean =>
  event.kind === "hit" ? event.from === you : (event.kind === "dodge" || event.kind === "orb" || event.kind === "rejected") && event.seat === you;

const same = (a: BattleEvent, b: BattleEvent): boolean =>
  a.kind === b.kind && Math.abs(a.t - b.t) <= SAME_MS && (a.kind !== "hit" || b.kind !== "hit" || a.move === b.move);

/** `during`: the room has it, but lets the move that began at this time end first. */
type Sent = { action: Action; at: number; number: number; during?: number };

export class BattleFeed {
  private state: BattleState | null = null;
  /** The battle's clock minus the page's. */
  private ahead: number | null = null;
  private lastT = 0;
  /** When the entrance or the turn of a Max phase ends, on the clock of the page. */
  private partEnds: { part: string; at: number } | null = null;
  /** What the room has not answered yet, with its number: the room counts the actions. */
  private pending: Sent[] = [];
  private sent = 0;
  /** The attack button is held down. The state does not say so. */
  private held: Action | null = null;
  private foreseen: BattleEvent[] = [];
  private shown: ShownEvent[] = [];
  private nextId = 1;
  private version = 0;
  private cached: { key: string; state: BattleState } | null = null;

  constructor(
    private you: number,
    private forecast: Forecast | null,
  ) {}

  /** The whole battle, at its start or after a new connection. */
  begin(state: BattleState, events: BattleEvent[], now: number, ackOf = 0) {
    this.ahead = null;
    this.partEnds = null;
    this.lastT = state.t;
    this.pending = [];
    this.sent = ackOf;
    this.held = null;
    this.foreseen = [];
    this.receive(state, events, now, ackOf);
  }

  change(change: Change<BattleState>, events: BattleEvent[], now: number, ackOf?: number) {
    if (this.state) this.receive(applyChange(this.state, change), events, now, ackOf);
  }

  private receive(state: BattleState, events: BattleEvent[], now: number, ackOf: number | undefined) {
    this.state = state;
    this.version++;
    const ahead = state.t - now;
    // The quickest message knows the time best. After a Max phase, in which the clock stood still, it starts anew.
    if (this.ahead === null || ahead > this.ahead || ahead < this.ahead - HORIZON_MS) this.ahead = ahead;
    else this.ahead += (ahead - this.ahead) * 0.02;
    if (state.stage === "max") {
      const part = `${state.maxPhase} ${state.maxTurn}`;
      const at = now + state.maxLeft;
      // Here too the quickest message knows it best.
      this.partEnds = { part, at: this.partEnds?.part === part ? Math.min(this.partEnds.at, at) : at };
    }
    const move = state.seats[this.you]?.move;
    this.pending = this.pending.flatMap((sent) => {
      const { action, number, at, during } = sent;
      if (now - at > PENDING_MS) return [];
      if (during !== undefined) return move?.startedAt === during ? [sent] : [];
      if (ackOf === undefined || number > ackOf) return [sent];
      return !inPhase(action) && move && move.startedAt < action.t && !(action.do === "fast" && action.hold !== undefined) ? [{ ...sent, during: move.startedAt }] : [];
    });
    for (const event of events) {
      const known = mine(event, this.you) ? this.foreseen.findIndex((f) => same(f, event)) : -1;
      if (known >= 0) this.foreseen.splice(known, 1);
      else this.show(event, now);
    }
    this.foreseen = this.foreseen.filter((f) => state.t - f.t <= SAME_MS);
  }

  private show(event: BattleEvent, now: number) {
    this.shown.push({ event, at: now, id: this.nextId++ });
  }

  /** The visitor has done something. */
  act(action: Action, now: number) {
    this.pending.push({ action, at: now, number: ++this.sent });
    if (action.do === "fast" && action.hold !== undefined) this.held = action.hold ? action : null;
    this.version++;
  }

  /** The battle's clock, for the time of an action. */
  time(now: number): number {
    const { state } = this;
    if (!state) return 0;
    if (!runs(state) || this.ahead === null) return state.t;
    this.lastT = Math.min(state.t + HORIZON_MS, Math.max(state.t, now + this.ahead, this.lastT));
    return this.lastT;
  }

  look(now: number): Look | null {
    const { state } = this;
    if (!state) return null;
    const t = this.time(now);
    let picture = state;
    if (this.forecast && runs(state)) {
      // The engine goes in steps, so there is something new only once in a step.
      const key = `${this.version} ${Math.floor(t / STEP_MS)}`;
      if (this.cached?.key !== key) {
        const actions = this.pending.map((p) => p.action);
        if (this.held && !actions.includes(this.held)) actions.unshift(this.held);
        const answer = t > state.t || actions.length ? this.forecast(state, actions, t) : { state, events: [] };
        this.cached = { key, state: answer.state };
        for (const event of answer.events) {
          if (!mine(event, this.you) || this.foreseen.some((f) => same(f, event))) continue;
          this.foreseen.push(event);
          this.show(event, now);
        }
      }
      picture = this.cached.state;
    }
    this.shown = this.shown.filter((s) => now - s.at < KEEP_MS);
    const chosen = state.stage === "max" ? Math.max(state.seats[this.you].chosen, ...this.pending.map(({ action }) => (inPhase(action) && "turn" in action && action.phase === state.maxPhase ? action.turn : 0))) : 0;
    const left = state.stage === "max" && this.partEnds ? Math.max(0, this.partEnds.at - now) : 0;
    return { state: picture, t, events: this.shown, chosen, left };
  }
}
