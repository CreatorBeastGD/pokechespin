/** The forecast against a room that runs the same engine at the end of a slow line. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { BLISSEY, CINDERACE, CRYOGONAL, META, data, seat, setup } from "../../../../multiplayer/test/battles";
import { changeBetween } from "../../../../lib/multiplayer/changes";
import { createBattle, step, type Battle } from "../../../../lib/multiplayer/engine";
import { STEP_MS, type Action, type BattleEvent, type BattleState } from "../../../../lib/multiplayer/types";
import { BattleFeed, HORIZON_MS, makeForecast } from "../feed";

const battle = setup(...CRYOGONAL, [seat([CINDERACE, META, BLISSEY]), seat([CINDERACE, META, BLISSEY])]);
const YOU = 0;
const LATE_MS = 80;
const COPY = (value: unknown) => JSON.parse(JSON.stringify(value));

/** A room and a visitor, on one clock that the test moves. */
class Line {
  now = 0;
  feed = new BattleFeed(YOU, makeForecast({ ...battle, seed: 0 }, data));
  room: Battle = createBattle(battle, data);
  sent: BattleState = this.room.state;
  private down: { at: number; act: () => void }[] = [];
  private up: { at: number; action: Action }[] = [];
  private handled = 0;
  happened: BattleEvent[] = [];
  shown = new Map<number, BattleEvent>();
  broken = false;

  constructor() {
    this.feed.begin(COPY(this.room.state), [], 0);
  }
  act(action: Record<string, unknown>) {
    const whole = { seat: YOU, t: Math.floor(this.feed.time(this.now) / STEP_MS) * STEP_MS, ...action } as Action;
    this.feed.act(whole, this.now);
    this.up.push({ at: this.now + LATE_MS, action: whole });
  }
  /** One picture, 20 ms after the last. */
  tick() {
    this.now += 20;
    if (this.now % STEP_MS === 0) {
      const arrived = this.up.filter((a) => a.at <= this.now);
      this.up = this.up.filter((a) => a.at > this.now);
      this.handled += arrived.length;
      const { handled } = this;
      const after = step(this.room, arrived.map((a) => a.action));
      this.room = after.battle;
      this.happened.push(...after.events);
      const { t, ...rest } = (changeBetween(this.sent, after.state) ?? {}) as Partial<BattleState>;
      if (Object.keys(rest).length || arrived.length || this.now % 1000 === 0) {
        const message = COPY({ change: { t, ...rest }, events: after.events });
        this.sent = after.state;
        if (!this.broken) this.down.push({ at: this.now + LATE_MS, act: () => this.feed.change(message.change, message.events, this.now, arrived.length ? handled : undefined) });
      }
    }
    for (const message of this.down.filter((m) => m.at <= this.now)) message.act();
    this.down = this.down.filter((m) => m.at > this.now);
    const look = this.feed.look(this.now)!;
    for (const { event, id } of look.events) this.shown.set(id, event);
    return look;
  }
  run(ms: number) {
    let look = this.tick();
    for (const end = this.now + ms; this.now < end; ) look = this.tick();
    return look;
  }
}
const hits = (events: Iterable<BattleEvent>) => [...events].filter((e) => e.kind === "hit" && e.from === YOU);

test("a tap shows at once, and its hit once", () => {
  const line = new Line();
  line.run(4000);
  line.act({ do: "fast" });
  assert.equal(line.tick().state.seats[YOU].move?.kind, "fast");
  assert.equal(line.room.state.seats[YOU].move, null);
  const look = line.run(2500);
  assert.equal(hits(line.happened).length, 1);
  assert.equal(hits(line.shown.values()).length, 1);
  assert.deepEqual(look.state.seats[YOU].members, line.room.state.seats[YOU].members);
  assert.equal(look.state.seats[YOU].damage, line.room.state.seats[YOU].damage);
});

test("holding, swapping, dodging: every hit is shown once and the picture ends where the room is", () => {
  const line = new Line();
  line.run(3200);
  line.act({ do: "fast", hold: true });
  let last = 0;
  for (let i = 0; i < 600; i++) {
    const look = line.tick();
    if (i % 90 === 40) line.act({ do: "dodge" });
    if (i === 300) line.act({ do: "swap", to: 1 });
    // The clock never goes back and stays near the room's.
    assert.ok(look.t >= last, `${look.t} after ${last}`);
    last = look.t;
    assert.ok(Math.abs(look.t - line.room.state.t) <= STEP_MS + 250, `${look.t} with the room at ${line.room.state.t}`);
  }
  line.act({ do: "fast", hold: false });
  const look = line.run(3000);
  assert.ok(hits(line.happened).length > 5);
  assert.equal(hits(line.shown.values()).length, hits(line.happened).length);
  const all = (kind: string, events: Iterable<BattleEvent>) => [...events].filter((e) => e.kind === kind && "seat" in e && e.seat === YOU).length;
  assert.equal(all("dodge", line.shown.values()), all("dodge", line.happened));
  assert.deepEqual(look.state.seats, line.room.state.seats);
  assert.deepEqual(look.state.boss, line.room.state.boss);
});

test("without news the clock stops, and a new beginning sets everything right", () => {
  const line = new Line();
  line.run(4000);
  line.broken = true;
  const before = line.run(300).t;
  const look = line.run(5000);
  assert.ok(look.t - before <= HORIZON_MS + 1000);
  assert.ok(line.room.state.t - look.t > 2000);
  line.broken = false;
  line.sent = line.room.state;
  line.feed.begin(COPY(line.room.state), [], line.now);
  assert.equal(line.feed.look(line.now)?.t, line.room.state.t);
});

test("in a Max phase the clock stands still and a choice counts at once", () => {
  const state: BattleState = { ...createBattle(battle, data).state, t: 9000, stage: "max", maxPhase: 2, maxTurn: 1, maxLeft: 3000 };
  const feed = new BattleFeed(YOU, makeForecast(battle, data));
  feed.begin(state, [], 100);
  assert.equal(feed.look(100)?.chosen, 0);
  // The clock of the turn runs between the messages; a message that was late does not set it back.
  assert.equal(feed.look(400)?.left, 2700);
  feed.change({ maxLeft: 2000 }, [], 1300);
  assert.equal(feed.look(1300)?.left, 1800);
  feed.act({ seat: YOU, phase: 2, turn: 1, do: "maxGuard" }, 200);
  const look = feed.look(1500);
  assert.equal(look?.chosen, 1);
  assert.equal(look?.t, 9000);
  feed.change({ seats: { [YOU]: { chosen: 1 } } }, [], 1600, 1);
  assert.equal(feed.look(1700)?.chosen, 1);
});

test("what the room refuses is said once", () => {
  const line = new Line();
  line.run(4000);
  line.act({ do: "charged" });
  line.run(1000);
  assert.equal([...line.shown.values()].filter((e) => e.kind === "rejected").length, 1);
});
