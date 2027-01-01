import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { RoomLink, savedSeat, type Entry, type Link, type Socket } from "../room";

const kept = new Map<string, string>();
Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v), removeItem: (k: string) => kept.delete(k) } });
beforeEach(() => {
  Math.random = () => 0.5;
  kept.clear();
  mock.timers.reset();
  mock.timers.enable({ apis: ["setTimeout"] });
});

class FakeSocket implements Socket {
  readyState = 0;
  sent: any[] = [];
  onopen: Socket["onopen"] = null;
  onclose: Socket["onclose"] = null;
  onmessage: Socket["onmessage"] = null;
  send(text: string) {
    this.sent.push(JSON.parse(text));
  }
  close() {
    this.readyState = 3;
  }
  opens() {
    this.readyState = 1;
    this.onopen?.();
  }
  breaks(code?: number, reason?: string) {
    this.readyState = 3;
    this.onclose?.({ code, reason });
  }
  says(message: unknown) {
    this.onmessage?.({ data: JSON.stringify(message) });
  }
}
const ROOM = { type: "room", room: "ABC", you: 1, seatId: "s1", setup: { seats: [] }, ready: [false, false] };
const state = (stage: string) => ({ type: "state", state: { stage, t: 0 }, events: [] });

function visit(entry: Entry) {
  const sockets: FakeSocket[] = [];
  const seen = { links: [] as Link[], rooms: 0, errors: [] as string[], changes: 0 };
  const link = new RoomLink(entry, {
    onLink: (l) => seen.links.push(l),
    onRoom: () => seen.rooms++,
    onState: () => {},
    onChange: () => seen.changes++,
    onError: (m) => seen.errors.push(m),
  }, () => {
    const socket = new FakeSocket();
    sockets.push(socket);
    return socket;
  });
  return { link, sockets, seen, last: () => sockets[sockets.length - 1] };
}

test("after a break it goes back to its seat and says what was chosen meanwhile", () => {
  const { link, sockets, seen, last } = visit({ type: "join", room: "ABC", name: "Ann" });
  last().opens();
  assert.deepEqual(last().sent, [{ type: "join", room: "ABC", name: "Ann" }]);
  last().says(ROOM);
  assert.equal(savedSeat("ABC"), "s1");
  link.setReady(true);
  assert.deepEqual(last().sent[1], { type: "ready", ready: true });
  last().breaks();
  assert.equal(seen.links[seen.links.length - 1], "broken");
  link.setReady(false);
  assert.equal(link.act({ seat: 1, t: 0, do: "fast" }), false);
  mock.timers.tick(500);
  assert.equal(sockets.length, 2);
  last().opens();
  assert.deepEqual(last().sent, [{ type: "rejoin", room: "ABC", seatId: "s1" }]);
  last().says(ROOM);
  assert.deepEqual(last().sent[1], { type: "ready", ready: false });
  assert.equal(seen.links[seen.links.length - 1], "open");
});

test("it waits longer after each try, and not at all when the phone wakes up", () => {
  const { link, sockets, last } = visit({ type: "join", room: "ABC", name: "Ann" });
  last().breaks();
  mock.timers.tick(500);
  assert.equal(sockets.length, 2);
  last().breaks();
  mock.timers.tick(500);
  assert.equal(sockets.length, 2);
  link.wake();
  assert.equal(sockets.length, 3);
  mock.timers.tick(10_000);
  assert.equal(sockets.length, 3);
});

test("a seat that is gone: in again by the door", () => {
  const { seen, last } = visit({ type: "join", room: "ABC", name: "Ann", seatId: "old" });
  last().opens();
  last().says({ type: "error", message: "Your seat is not there any more." });
  assert.deepEqual(last().sent[1], { type: "join", room: "ABC", name: "Ann" });
  assert.deepEqual(seen.errors, []);
  last().says({ type: "error", message: "The room is full." });
  assert.deepEqual(seen.errors, ["The room is full."]);
});

test("silence in a battle is a broken connection, silence in the lobby is not", () => {
  const { sockets, seen, last } = visit({ type: "join", room: "ABC", name: "Ann" });
  last().opens();
  last().says(ROOM);
  mock.timers.tick(60_000);
  assert.equal(sockets.length, 1);
  last().says(state("fight"));
  mock.timers.tick(2900);
  last().says({ type: "change", change: { t: 2900 }, events: [] });
  mock.timers.tick(2900);
  assert.equal(sockets.length, 1);
  mock.timers.tick(200);
  mock.timers.tick(500);
  assert.equal(sockets.length, 2);
  // The old connection has nothing to say any more.
  sockets[0].says({ type: "change", change: { t: 9 }, events: [] });
  assert.equal(seen.changes, 1);
  last().opens();
  last().says(ROOM);
  last().says(state("won"));
  mock.timers.tick(60_000);
  assert.equal(sockets.length, 2);
});

test("leaving gives the seat free, going to another page keeps it", () => {
  const a = visit({ type: "join", room: "ABC", name: "Ann" });
  a.last().opens();
  a.last().says(ROOM);
  a.link.close(false);
  assert.equal(a.last().sent.length, 1);
  assert.equal(savedSeat("ABC"), "s1");
  const b = visit({ type: "join", room: "ABC", name: "Ann", seatId: "s1" });
  b.last().opens();
  b.last().says(ROOM);
  b.link.close(true);
  assert.deepEqual(b.last().sent[1], { type: "leave" });
  assert.equal(savedSeat("ABC"), undefined);
  mock.timers.tick(60_000);
  assert.equal(b.sockets.length, 1);
});

test("a battle that was opened somewhere else is not taken back", () => {
  const { sockets, seen, last } = visit({ type: "join", room: "ABC", name: "Ann" });
  last().opens();
  last().says(ROOM);
  last().says(state("fight"));
  last().says({ type: "error", message: "Too many messages." });
  last().says({ type: "change", change: {}, events: [] });
  last().says({ type: "error", message: "You have opened this battle somewhere else." });
  mock.timers.tick(3100);
  mock.timers.tick(60_000);
  assert.equal(sockets.length, 1);
  assert.equal(seen.links[seen.links.length - 1], "ended");
});

test("a room that is not there any more is not asked for again and again", () => {
  const { sockets, seen, last } = visit({ type: "join", room: "ABC", name: "Ann" });
  last().opens();
  last().says(ROOM);
  last().breaks();
  mock.timers.tick(500);
  last().opens();
  last().says({ type: "error", message: "There is no such room." });
  last().says({ type: "error", message: "There is no such room." });
  assert.deepEqual(last().sent.map((m) => m.type), ["rejoin", "join"]);
  assert.deepEqual(seen.errors, ["There is no such room."]);
  assert.equal(seen.links[seen.links.length - 1], "ended");
  mock.timers.tick(60_000);
  assert.equal(sockets.length, 2);
});

test("when the server closes for good, its reason is shown and nothing is tried again", () => {
  for (const reason of ["Nobody has done anything in this room for a while. It is closed.", ""]) {
    const { sockets, seen, last } = visit({ type: "join", room: "ABC", name: "Ann" });
    last().opens();
    last().says(ROOM);
    last().breaks(4000, reason);
    mock.timers.tick(60_000);
    assert.equal(sockets.length, 1);
    assert.deepEqual(seen.errors, reason ? [reason] : []);
    assert.equal(seen.links[seen.links.length - 1], "ended");
  }
});

test("a battle that goes back to the lobby: silence is no broken connection any more", () => {
  const { sockets, last } = visit({ type: "join", room: "ABC", name: "Ann" });
  last().opens();
  last().says({ ...ROOM, playing: true });
  last().says(state("fight"));
  last().says({ ...ROOM, playing: false });
  mock.timers.tick(60_000);
  assert.equal(sockets.length, 1);
});
