/** Browsers for the tests: real WebSockets, and the state put together from the changes as a page does it. */
import { WebSocket } from "ws";
import { applyChange } from "../../lib/multiplayer/changes";
import { isOver } from "../../lib/multiplayer/engine";
import type { Action, BattleEvent, BattleState, FromRoom, ToRoom } from "../../lib/multiplayer/types";

type RoomMessage = Extract<FromRoom, { type: "room" }>;

/** Without the seat and the time: the room knows them. */
type Tap = Action extends infer A ? (A extends Action ? Omit<A, "seat" | "t"> : never) : never;

export class Person {
  room!: RoomMessage;
  state: BattleState | null = null;
  events: BattleEvent[] = [];
  errors: string[] = [];
  bytes = 0;
  messages = 0;
  acknowledged = 0;
  /** Taps since the last whole state; the room counts from there. */
  taps = 0;
  wholeStates = 0;
  closed = false;
  code = 0;
  reason = "";
  /** Called after every new state. */
  play: ((person: Person) => void) | null = null;
  private checks = new Set<() => void>();

  private constructor(readonly socket: WebSocket) {
    socket.on("message", (data) => this.received(String(data)));
    socket.on("close", (code, reason) => {
      Object.assign(this, { closed: true, code, reason: String(reason) });
      this.look();
    });
    socket.on("error", () => {});
  }

  static async connect(port: number, origin?: string, headers?: Record<string, string>, path = ""): Promise<Person> {
    const socket = new WebSocket(`ws://127.0.0.1:${port}${path}`, { origin, headers });
    const person = new Person(socket);
    await new Promise((resolve, reject) => socket.once("open", resolve).once("error", reject));
    return person;
  }

  private received(text: string): void {
    this.bytes += Buffer.byteLength(text);
    this.messages++;
    const m: FromRoom = JSON.parse(text);
    if (m.type === "room") this.room = m;
    else if (m.type === "error") this.errors.push(m.message);
    else {
      if (m.type === "state") {
        this.wholeStates++;
        this.taps = this.acknowledged = 0;
      }
      this.state = m.type === "state" ? m.state : applyChange(this.state!, m.change);
      this.events.push(...m.events);
      if (m.ackOf !== undefined) this.acknowledged = m.ackOf;
      this.play?.(this);
    }
    this.look();
  }
  private look(): void {
    this.checks.forEach((check) => check());
  }

  send(message: ToRoom): void {
    this.socket.send(JSON.stringify(message));
  }
  tap(tap: Tap): void {
    this.taps++;
    this.send({ type: "action", action: { seat: 99, t: this.state?.t ?? 0, ...tap } as unknown as Action });
  }

  /** Waits until it is true. */
  until(what: string, check: (person: Person) => unknown, withinMs = 10_000): Promise<void> {
    return new Promise((resolve, reject) => {
      const done = () => {
        if (!check(this)) return;
        clearTimeout(timer);
        this.checks.delete(done);
        resolve();
      };
      const timer = setTimeout(() => {
        this.checks.delete(done);
        reject(new Error(`Not within ${withinMs} ms: ${what}. ${JSON.stringify({ errors: this.errors, t: this.state?.t, stage: this.state?.stage })}`));
      }, withinMs);
      this.checks.add(done);
      done();
    });
  }
  over(withinMs?: number): Promise<void> {
    return this.until("the end of the battle", (p) => p.state && isOver(p.state) && !p.room.playing, withinMs);
  }
  /** As when the phone loses the net. */
  lose(): void {
    this.socket.terminate();
  }
  close(): void {
    this.socket.close();
  }
}
