/**
 * The players of empty seats. They ask the Pokebattler server what to do next (POST <address>/bots/actions, see
 * BotQuestion) and play a simple rule of their own while there is no answer. The battle never waits for them.
 */
import { isOut, isOver, type Battle, type MemberValues, type MoveValues } from "./engine";
import type { Action, BattleEvent, BattleState, BotAnswer, BotAnswers, BotQuestion, Seat } from "./types";

export const BOT_API = "https://fight.pokebattler.com";

const FOR_MS = 5000;
/** The pace of the lists, one that is still under way, and the own one. */
const ANSWER_WITHIN_MS = 2000;
const REQUEST_WITHIN_MS = 1000;
const BATTLES_PER_LIST = 1000;
const ASK_EVERY_MS = 500;
/** Asks again when the actions it has end this soon. */
const AHEAD_MS = 1000;
/** After this many failures in a row it asks only every PAUSE_MS. */
const FAILURES = 3;
const PAUSE_MS = 15000;
const ACTIONS_PER_ANSWER = 400;
const SWAP_TAKES_MS = 500;
const DODGE_TAKES_MS = 500;
/** The rule does not wait until the last moment. */
const SPARE_MS = 200;

// ---------------------------------------------------------------- the rule without a server

/** The place of the highest value among those who can still fight, the first one of equals. */
function best(state: BattleState, seat: number, value: (place: number) => number): number {
  const { members, active } = state.seats[seat];
  const able = members.map((_, j) => j).filter((j) => !members[j].fainted);
  return able.reduce((a, b) => (value(b) > value(a) ? b : a), able[0] ?? active);
}

/** Max meter per second with this charged attack and the fast attacks it needs. */
export function chargeRate({ fast }: MemberValues, charged: MoveValues): number {
  const fasts = Math.ceil(-charged.energy / fast.energy);
  return (fast.meter * fasts + charged.meter) / (fast.durationMs * fasts + charged.durationMs);
}
export const bestCharged = (m: MemberValues) => (m.charged2 && chargeRate(m, m.charged2) > chargeRate(m, m.charged) ? "charged2" : "charged");

/** What a bot does now, from what every player can see. Null: nothing, for example while it is busy. */
export function ownRule(battle: Battle, seat: number): Action | null {
  const { state, values } = battle;
  const own = state.seats[seat];
  const team = values.team[seat];
  const { t } = state;
  if (isOut(own) || isOver(state)) return null;
  const strong = state.boss.desperate ? 1 : 0;
  /** HP that are left after an attack, as a share of all HP. */
  const left = (j: number, damage: number) => (own.members[j].hp + own.members[j].shield - damage) / own.members[j].maxHp;

  if (state.stage === "max") return inMaxPhase(battle, seat, left, strong);
  if (state.stage !== "fight" || own.move) return null;

  const charger = best(state, seat, (j) => chargeRate(team[j], team[j][bestCharged(team[j])]!));
  const { next } = state.boss;
  if (next && (next.target === null || next.target === seat)) {
    const single = next.target === seat;
    const against = (j: number) => team[j].fromBoss[single ? "dodged" : "everybody"][strong];
    const tank = best(state, seat, (j) => left(j, against(j)));
    // First to the one who takes the attack best, unless the one who fights loses little by it. Then the dodge.
    const swap = tank !== own.active && left(own.active, against(own.active)) < 0.5;
    const dodge = single && t < next.dodgeUntil && !next.dodged;
    const member = team[own.active];
    const latest = swap || dodge ? (single ? next.dodgeUntil : next.hitsAt) - (swap ? SWAP_TAKES_MS : 0) - SPARE_MS : Infinity;
    if (t + member.fast.durationMs > latest) return swap ? { seat, t, do: "swap", to: tank } : { seat, t, do: own.hasOrb ? "orb" : "dodge" };
    if (own.hasOrb && !dodge && t + DODGE_TAKES_MS <= latest) return { seat, t, do: "orb" };
    const kind = bestCharged(member);
    const charged = member[kind]!;
    const ready = own.members[own.active].energy >= -charged.energy && t + charged.durationMs <= latest;
    return { seat, t, do: ready ? kind : "fast" };
  }

  if (own.hasOrb) return { seat, t, do: "orb" };
  if (charger !== own.active) return { seat, t, do: "swap", to: charger };
  const kind = bestCharged(team[own.active]);
  if (own.members[own.active].energy >= -team[own.active][kind]!.energy) return { seat, t, do: kind };
  return { seat, t, do: "fast" };
}

function inMaxPhase(battle: Battle, seat: number, left: (j: number, damage: number) => number, strong: 0 | 1): Action | null {
  const { state, setup, values } = battle;
  const own = state.seats[seat];
  const team = values.team[seat];
  const phase = state.maxPhase;
  const turn = state.maxTurn;
  const role = setup.seats[seat].role ?? "attack";

  const attacker = best(state, seat, (j) => team[j].maxAttack.damage);
  const shieldFits = (j: number) => team[j].guard > 0 && own.members[j].shield + team[j].guard <= team[j].maxShield;
  if (turn === 0) {
    let to = attacker;
    if (role === "tank") {
      const tank = best(state, seat, (j) => (team[j].guard ? 1 : 0) + left(j, (team[j].fromBoss.everybody[strong] + team[j].fromBoss.dodged[strong]) / 2));
      // With a good part of the shield left, attacking is worth more, as in AdvancedSimulationDynamax.
      if (team[tank].guard && own.members[tank].shield < team[tank].maxShield - 2.5 * team[tank].guard) to = tank;
    } else if (role === "heal") {
      const healer = best(state, seat, (j) => team[j].spirit);
      if (team[healer].spirit) to = healer;
    }
    return to === own.active ? null : { seat, phase, do: "maxSwap", to };
  }
  if (own.chosen >= turn) return null;
  const hurt = state.seats.some((s) => !isOut(s) && s.members[s.active].hp < s.members[s.active].maxHp);
  if (role === "heal" && team[own.active].spirit && hurt) return { seat, phase, turn, do: "maxSpirit" };
  if (role !== "attack" && shieldFits(own.active)) return { seat, phase, turn, do: "maxGuard" };
  return { seat, phase, turn, do: "maxAttack" };
}

// ---------------------------------------------------------------- asking the server

/** `count`: the requests to the server, for the metrics. */
export type Ask = ((question: BotQuestion, signal: AbortSignal) => Promise<BotAnswer>) & { count?: { requests: number; failed: number } };

/**
 * One request every `paceMs` for the bots of all rooms, and never two at the same time. So the server is asked about
 * twice a second, however many rooms there are; what finds no place in a list goes into the next one.
 */
export function askServer(address: string = BOT_API, paceMs: number = ASK_EVERY_MS): Ask {
  const url = `${address.replace(/\/+$/, "")}/bots/actions`;
  const count = { requests: 0, failed: 0 };
  let waiting: { text: string; signal: AbortSignal; resolve: (answer: BotAnswer) => void; reject: (error: Error) => void }[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;
  let nextAt = 0, failures = 0, asking = false;

  const plan = () => {
    if (!timer && !asking && waiting.length) timer = setTimeout(send, Math.max(0, nextAt - Date.now()));
  };
  const send = async () => {
    timer = null;
    // Battles that are over meanwhile need no answer.
    const open = waiting.filter((w) => !w.signal.aborted);
    const list = open.slice(0, BATTLES_PER_LIST);
    waiting = open.slice(BATTLES_PER_LIST);
    if (!list.length) return;
    asking = true;
    nextAt = Date.now() + paceMs;
    count.requests++;
    try {
      const body = `{"battles":[${list.map((w) => w.text).join(",")}]}`;
      const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body, signal: AbortSignal.timeout(REQUEST_WITHIN_MS) });
      if (!response.ok) throw new Error(`The bot server answered ${response.status}.`);
      const { battles } = (await response.json()) as BotAnswers;
      if (!Array.isArray(battles) || battles.length !== list.length) throw new Error("The bot server answered something else.");
      failures = 0;
      list.forEach((w, i) => {
        const answer = battles[i];
        if (answer && "actions" in answer) w.resolve(answer);
        else w.reject(new Error(answer?.message ?? "No answer for this battle."));
      });
    } catch (error) {
      count.failed++;
      failures++;
      const rejected = [...list];
      if (failures >= FAILURES) {
        nextAt = Date.now() + PAUSE_MS;
        rejected.push(...waiting.splice(0));
      }
      for (const w of rejected) w.reject(error instanceof Error ? error : new Error(String(error)));
    }
    asking = false;
    plan();
  };
  const ask = (question: BotQuestion, signal: AbortSignal) => new Promise<BotAnswer>((resolve, reject) => {
    if (failures >= FAILURES && Date.now() < nextAt) return reject(new Error("The bot server is left in peace for a while."));
    waiting.push({ text: JSON.stringify(question), signal, resolve, reject });
    plan();
  });
  return Object.assign(ask, { count });
}

const usable = (answer: BotAnswer, bots: number[]): Action[] => {
  if (!Array.isArray(answer?.actions)) throw new Error("The bot server answered something else.");
  return answer.actions
    .slice(0, ACTIONS_PER_ANSWER)
    .filter((a: any) => a && bots.includes(a.seat) && typeof a.do === "string" && (Number.isFinite(a.t) || Number.isInteger(a.phase)));
};

/**
 * All bots of one room. Call `actions` before every step with the events of the step before.
 * `now` is real time in ms; `ask: null` plays only the own rule.
 */
export class Bots {
  private plan: Action[] = [];
  private planUntil = -Infinity;
  private planPhase = -1;
  private question: { abort: AbortController; askedAt: number } | null = null;
  private lastAsked = -Infinity;
  private failures = 0;
  private news = true;
  private announcedAt: number | null = null;
  /** Questions sent and answers used, for the health page and the tests. */
  readonly count = { asked: 0, answered: 0, failed: 0 };

  constructor(private readonly ask: Ask | null, private readonly now: () => number = Date.now) {}

  actions(battle: Battle, seats: number[], events: readonly BattleEvent[] = []): Action[] {
    const { state } = battle;
    if (!seats.length || isOver(state) || state.stage === "countdown") return [];
    const announcedAt = state.boss.next?.announcedAt ?? null;
    if ((announcedAt !== null && announcedAt !== this.announcedAt) || events.some((e) => e.kind === "faint" || e.kind === "phase")) this.news = true;
    this.announcedAt = announcedAt;
    this.maybeAsk(battle, seats);
    return seats.flatMap((seat) => this.forSeat(battle, seat));
  }

  /** Forgets the question that is under way; its answer is not used. */
  stop(): void {
    this.question?.abort.abort();
    this.question = null;
    this.plan = [];
    this.planUntil = -Infinity;
  }

  private forSeat(battle: Battle, seat: number): Action[] {
    const { state } = battle;
    const own = state.seats[seat];
    if (isOut(own)) return [];
    if (state.stage === "max") {
      if (state.maxTurn > 0 && own.chosen >= state.maxTurn) return [];
      const planned = this.plan.filter((a) => a.seat === seat && "phase" in a && a.phase === state.maxPhase);
      const due = planned.filter((a) => ("turn" in a ? a.turn === state.maxTurn : state.maxTurn === 0));
      if (due.length) {
        this.plan = this.plan.filter((a) => !due.includes(a));
        return due;
      }
      // The one who is out now is the one the plan wants for its turns.
      if (state.maxTurn === 0 && planned.length) return [];
      // There is time in a Max phase: an answer that is under way is waited for.
      if (this.question && !this.late()) return [];
      const action = ownRule(battle, seat);
      return action ? [action] : [];
    }
    if (state.t < this.planUntil && this.planPhase === state.maxPhase) {
      const due = this.plan.filter((a) => a.seat === seat && "t" in a && a.t <= state.t);
      if (due.length) this.plan = this.plan.filter((a) => !due.includes(a));
      return due;
    }
    const action = ownRule(battle, seat);
    return action ? [action] : [];
  }

  private late(): boolean {
    return this.question !== null && this.now() - this.question.askedAt >= ANSWER_WITHIN_MS;
  }

  private maybeAsk(battle: Battle, seats: number[]): void {
    if (this.late()) this.failed();
    if (!this.ask || this.question) return;
    const { state } = battle;
    const runsOut = state.stage === "fight" && (this.planPhase !== state.maxPhase || state.t + AHEAD_MS >= this.planUntil);
    if (!this.news && !runsOut) return;
    const since = this.now() - this.lastAsked;
    if (since < (this.failures >= FAILURES ? PAUSE_MS : ASK_EVERY_MS)) return;

    const question = { abort: new AbortController(), askedAt: this.now() };
    this.question = question;
    this.lastAsked = question.askedAt;
    this.news = false;
    this.count.asked++;
    const phase = state.maxPhase;
    const setup = { ...battle.setup, seed: 0, seats: battle.setup.seats.map((s): Seat => ({ ...s, name: "" })) };
    this.ask({ setup, state, bots: seats, forMs: FOR_MS }, question.abort.signal).then(
      (answer) => {
        if (this.question !== question) return;
        this.plan = usable(answer, seats);
        this.planUntil = state.t + FOR_MS;
        this.planPhase = phase;
        this.question = null;
        this.failures = 0;
        this.count.answered++;
      },
    ).catch(() => {
      if (this.question === question) this.failed();
    });
  }

  private failed(): void {
    this.question?.abort.abort();
    this.question = null;
    this.failures++;
    this.count.failed++;
    this.plan = [];
    this.planUntil = -Infinity;
  }
}
