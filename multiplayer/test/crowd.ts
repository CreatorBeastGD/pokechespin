/**
 * Many people for the measurement in load.ts. They play as a person does: hold the fast attack, dodge what is aimed
 * at them, choose in the Max phase, start a new battle when one is over, and come back after a break like the page.
 * Most messages are only searched for what matters here, so that one process can be hundreds of people.
 */
import { WebSocket } from "ws";
import type { BattleSetup, FromRoom } from "../../lib/multiplayer/types";
import { BLISSEY, INTELEON, META, RILLABOOM, seat, setup } from "./battles";

const WAITS_MS = [300, 700, 1500, 3000, 5000];
const SILENCE_MS = 3000;
const TAP_EVERY_MS = 1000;
const ENDED = 4000;
/** A strong boss, so that battles last a while. Bots take the other seats. */
const battle = (people: number): BattleSetup => setup(...INTELEON, Array.from({ length: 4 }, (_, i) => seat([RILLABOOM, BLISSEY, META], { bot: i >= people })));

/** What has happened since the last report. */
export interface Counts {
  failedConnects: number; refused: number; disconnects: number; returned: number; messages: number; bytes: number; battles: number;
  /** With everything around the messages, see onTheWire. */
  wireIn: number; wireOut: number;
  answers: number[]; behind: number[]; gaps: number[]; back: number[]; errors: Record<string, number>;
}
const nothing = (): Counts => ({ failedConnects: 0, refused: 0, disconnects: 0, returned: 0, messages: 0, bytes: 0, battles: 0, wireIn: 0, wireOut: 0, answers: [], behind: [], gaps: [], back: [], errors: {} });
let counts = nothing();

const IP_AND_TCP = 52, SEGMENT = 1400, TLS_RECORD = 22;
/** What opening a connection takes: TCP, the certificates, the HTTP request and its answer. */
const OPENING = { in: 5000, out: 2000 };
/** An estimate of the bytes on the line for one message, when nothing on the way puts several into one packet. */
const onTheWire = (bytes: number, tls: boolean) => {
  const sent = bytes + (bytes < 126 ? 6 : 8) + (tls ? TLS_RECORD : 0);
  return sent + Math.ceil(sent / SEGMENT) * IP_AND_TCP;
};

/** The whole number after `key`, or null. */
function numberAfter(text: string, key: string, from = 0): number | null {
  const at = text.indexOf(key, from);
  if (at < 0) return null;
  const value = parseInt(text.slice(at + key.length, at + key.length + 16), 10);
  return Number.isNaN(value) ? null : value;
}

class Visitor {
  code: string | null = null;
  over = false;
  private socket: WebSocket | null = null;
  private seatId = "";
  private you = -1;
  private stage = "";
  private t = 0;
  private phase = 0;
  private target: number | null = null;
  private announced = -1;
  private tries = 0;
  private sentAt: number[] = [];
  private handled = 0;
  private tappedAt = 0;
  private newsAt = 0;
  private clock: { at: number; t: number } | null = null;
  private behind = 0;
  private gap = 0;
  private back = 0;

  constructor(private readonly crowd: Crowd, private readonly people: number, private room: string | null, readonly seated: () => void) {
    this.connect();
  }

  /** One address after the other, as a proxy does when a server does not answer. */
  private connect([address, ...others] = this.crowd.addresses()): void {
    if (this.over) return;
    const socket = (this.socket = new WebSocket(address, { origin: this.crowd.origin, handshakeTimeout: 10_000, perMessageDeflate: false }));
    const tls = address.startsWith("wss:");
    let opened = false;
    counts.wireIn += OPENING.in;
    counts.wireOut += OPENING.out;
    socket.on("error", () => {});
    socket.on("open", () => {
      opened = true;
      if (this.seatId) this.send({ type: "rejoin", room: this.room, seatId: this.seatId });
      else if (this.room) this.send({ type: "join", room: this.room, name: "Load" });
      else this.send({ type: "create", setup: { ...battle(this.people), seed: 1 + Math.floor(Math.random() * 1e9) }, name: "Load" });
    });
    socket.on("message", (data: Buffer) => {
      counts.wireIn += onTheWire(data.length, tls);
      counts.wireOut += IP_AND_TCP;
      if (socket === this.socket) this.received(data.toString("latin1"));
    });
    socket.on("close", (code) => {
      if (socket !== this.socket) return;
      this.socket = null;
      if (this.over) return;
      if (!opened && others.length) return this.connect(others);
      if (!opened) counts.failedConnects++;
      else counts.disconnects++;
      if (code === ENDED) return this.end();
      this.clock = null;
      const wait = WAITS_MS[Math.min(this.tries++, WAITS_MS.length - 1)];
      setTimeout(() => this.connect(), wait * (0.5 + Math.random()));
    });
  }
  private end(): void {
    this.over = true;
    this.crowd.visitors.delete(this);
    this.socket?.close();
    this.seated();
  }
  private get fighting() { return this.stage === "fight" || this.stage === "countdown" || this.stage === "max"; }
  private send(message: object): boolean {
    if (this.socket?.readyState !== 1) return false;
    const text = JSON.stringify(message);
    counts.wireOut += onTheWire(text.length, this.socket.url.startsWith("wss:"));
    counts.wireIn += IP_AND_TCP;
    this.socket.send(text);
    return true;
  }
  private tap(action: object): void {
    if (this.send({ type: "action", action: { seat: this.you, t: this.t, ...action } })) this.sentAt.push(performance.now());
  }

  private received(text: string): void {
    counts.messages++;
    counts.bytes += text.length;
    if (!text.startsWith('{"type":"change"')) return this.seldom(JSON.parse(text));
    const ack = text.lastIndexOf('"ackOf":');
    if (ack > 0) this.acknowledged(parseInt(text.slice(ack + 8, ack + 24), 10));
    const t = numberAfter(text, '"change":{"t":');
    if (t === null) return this.news(this.t, this.stage);
    const stage = text.indexOf('"stage":"');
    const phase = numberAfter(text, '"maxPhase":');
    if (phase !== null) this.phase = phase;
    const next = text.indexOf('"next":{');
    const announced = next < 0 ? null : numberAfter(text, '"announcedAt":', next);
    if (next > 0) this.target = numberAfter(text, '"target":', next) ?? (text.startsWith("null", text.indexOf('"target":', next) + 9) ? null : this.target);
    this.news(t, stage < 0 ? this.stage : text.slice(stage + 9, text.indexOf('"', stage + 9)), numberAfter(text, '"maxTurn":'));
    if (announced !== null && announced !== this.announced) {
      this.announced = announced;
      if (this.target === this.you) this.tap({ do: "dodge" });
    }
  }

  private seldom(m: FromRoom): void {
    if (m.type === "room") {
      if (this.seatId && this.tries) counts.returned++;
      this.tries = 0;
      const first = !this.seatId;
      ({ you: this.you, seatId: this.seatId, room: this.room } = m);
      this.code = m.room;
      if (first) this.seated();
      if (!m.playing && !m.setup.seed) {
        this.stage = "";
        if (!m.ready[this.you]) this.send({ type: "ready", ready: true });
      }
    } else if (m.type === "state") {
      if (this.fighting && m.state.stage !== "countdown") this.back = Math.max(this.back, this.t - m.state.t);
      this.sentAt = [];
      this.handled = 0;
      this.clock = null;
      this.phase = m.state.maxPhase;
      this.announced = m.state.boss.next?.announcedAt ?? -1;
      this.news(m.state.t, m.state.stage, m.state.maxTurn);
    } else if (m.type === "error") {
      const told = m.message;
      counts.errors[told] = (counts.errors[told] ?? 0) + 1;
      if (!this.seatId) {
        counts.refused++;
        this.end();
      } else if (/seat|no such room/.test(told)) this.end();
    }
  }

  private acknowledged(count: number): void {
    const now = performance.now();
    for (const at of this.sentAt.splice(0, count - this.handled)) counts.answers.push(now - at);
    this.handled = count;
  }

  /** `turn`: the turn of the Max phase that has just begun. */
  private news(t: number, stage: string, turn: number | null = null): void {
    const now = Date.now();
    if (this.fighting && this.newsAt) this.gap = Math.max(this.gap, now - this.newsAt);
    // In the Max phase the clock of the battle stands still.
    if (stage !== "fight") {
      this.measureClock(this.newsAt);
      this.clock = null;
    } else {
      this.clock ??= { at: now, t };
    }
    this.newsAt = now;
    const before = this.stage;
    [this.t, this.stage] = [t, stage];
    if (stage === "fight" && now - this.tappedAt >= TAP_EVERY_MS) {
      this.tappedAt = now;
      this.tap({ do: "fast", hold: true });
    }
    if (stage === "max" && turn) this.tap({ do: "maxAttack", phase: this.phase, turn });
    if ((stage === "won" || stage === "lost") && before !== stage) {
      counts.battles++;
      this.newsAt = 0;
      if (this.you === 0) setTimeout(() => this.send({ type: "again", newSeed: true }), 500 + Math.random() * 1000);
    }
  }
  private measureClock(now: number): void {
    if (!this.clock) return;
    this.behind += now - this.clock.at - (this.t - this.clock.t);
    this.clock = { at: now, t: this.t };
  }

  /** Every second. */
  look(now: number): void {
    if (this.fighting && this.newsAt && now - this.newsAt > SILENCE_MS && this.socket?.readyState === 1) this.socket.terminate();
  }
  report(): void {
    this.measureClock(this.newsAt);
    counts.behind.push(this.behind);
    counts.gaps.push(this.newsAt && this.fighting ? Math.max(this.gap, Date.now() - this.newsAt) : this.gap);
    counts.back.push(this.back);
    this.behind = this.gap = this.back = 0;
  }
  get playing() { return this.fighting && this.socket?.readyState === 1; }
  get connected() { return this.socket?.readyState === 1; }
  leave(): void {
    this.over = true;
    this.send({ type: "leave" });
    this.socket?.close(1000);
  }
}

export class Crowd {
  readonly visitors = new Set<Visitor>();
  private leaving = false;

  constructor(private readonly all: string[], readonly origin: string | undefined) {
    setInterval(() => { const now = Date.now(); this.visitors.forEach((v) => v.look(now)); }, 1000).unref();
  }
  addresses = () => [...this.all].sort(() => Math.random() - 0.5);

  /** New rooms, spread over the time. */
  async add(rooms: number, people: number, overMs: number): Promise<void> {
    await Promise.all(Array.from({ length: rooms }, async (_, i) => {
      await new Promise((resolve) => setTimeout(resolve, ((i + Math.random()) * overMs) / rooms));
      let room: string | null = null;
      for (let p = 0; p < people && !this.leaving; p++) {
        const visitor: Visitor = await new Promise((resolve) => {
          const one: Visitor = new Visitor(this, people, room, () => resolve(one));
          this.visitors.add(one);
        });
        if (visitor.over) return;
        room = visitor.code;
      }
    }));
  }
  report() {
    this.visitors.forEach((v) => v.report());
    const all = [...this.visitors];
    const now = { ...counts, people: all.length, connected: all.filter((v) => v.connected).length, playing: all.filter((v) => v.playing).length };
    counts = nothing();
    return now;
  }
  async leave(): Promise<void> {
    this.leaving = true;
    this.visitors.forEach((v) => v.leave());
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}
export type Report = ReturnType<Crowd["report"]>;
