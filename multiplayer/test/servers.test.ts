/** Several servers with the same rooms. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, test } from "node:test";
import { Redis } from "ioredis";
import { newCode } from "../server/input";
import { Room, ROOM_OPTIONS } from "../server/room";
import { ENDED, RoomServer } from "../server/server";
import { REDIS_OPTIONS, RedisStore } from "../server/store";
import { BLISSEY, data, EXCA, META, RAIKOU, seat, setup } from "./battles";
import { Person } from "./people";
import { create, FAST, forget, join, lobby, open, plays, ready } from "./rooms";

const LATER = /cannot be opened or joined at the moment/;
const metrics = async (port: number) => (await fetch(`http://127.0.0.1:${port}/metrics`)).text();
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// They mostly wait, so they run side by side.
describe("several servers", { concurrency: true }, () => {

test("two servers, one store: people on both, and one goes on when the other stops", async () => {
  const one = await open({ room: { ...FAST, stepEveryMs: 30 } });
  const two = await open({ room: { ...FAST, stepEveryMs: 30, awayMs: 3000 } }, one);
  const battle = setup(...RAIKOU, Array.from({ length: 4 }, (_, i) => seat([EXCA, META, BLISSEY], { bot: i >= 2 })));
  const ana = plays(await create(one.port, battle));
  const ben = plays(await join(two.port, ana.room.room, "Ben"));
  assert.deepEqual([one.server.health().rooms, two.server.health().rooms], [1, 0]);
  ready(ana, ben);
  await ben.until("Ben's own attacks", (p) => p.state && p.state.seats[1].damage > 0);

  await one.server.kill();
  const t = ben.state!.t;
  await ben.until("the battle goes on", (p) => p.state!.t > t + 1500);
  assert.equal(two.server.health().rooms, 1);
  const back = plays(await Person.connect(two.port));
  back.send({ type: "rejoin", room: ana.room.room, seatId: ana.room.seatId });
  await back.until("Ana's seat", (p) => p.room?.you === 0 && p.state);
  await Promise.all([back.over(20_000), ben.over(20_000)]);
  assert.deepEqual(back.state, ben.state);
});

test("a server that is closed hands its rooms over", async () => {
  const one = await open();
  const two = await open({}, one);
  const ana = await create(one.port);
  const { room, seatId } = ana.room;
  await one.server.close();
  const again = await Person.connect(two.port);
  again.send({ type: "rejoin", room, seatId });
  await again.until("the lobby", (p) => p.room);
  assert.equal(again.room.you, 0);
});

test("whoever is sent away comes back to the battle; not all are sent at once", async () => {
  const one = await open({ goodbyeMs: 300, maxRoomsPerAddress: 9, room: { ...FAST, stepEveryMs: 100 } });
  const two = await open({ room: { ...FAST, stepEveryMs: 100 } }, one);
  const people = await Promise.all(Array.from({ length: 6 }, () => create(one.port, lobby(1))));
  ready(...people);
  await Promise.all(people.map((p) => p.until("the battle", () => p.state)));
  // One of them has company on the other server.
  const ben = await join(two.port, people[0].room.room, "Ben");
  const closedAt: number[] = [];
  const back = people.map(async (p) => {
    await p.until("the end of the connection", () => p.closed);
    closedAt.push(Date.now());
    assert.equal(p.code, 1012);
    const again = await Person.connect(two.port);
    again.send({ type: "rejoin", room: p.room.room, seatId: p.room.seatId });
    await again.until("the battle", () => again.state, 2000);
    assert.ok(again.state!.t >= p.state!.t, "nothing is lost");
    const { t } = again.state!;
    await again.until("the battle goes on", () => again.state!.t > t + 1000, 2000);
  });
  const benWas = ben.state!.t;
  // He taps in the moment in which he hears from the other server.
  let states = ben.wholeStates;
  ben.play = () => {
    if (ben.wholeStates === states) return;
    states = ben.wholeStates;
    ben.tap({ do: "fast", hold: true });
  };
  await one.server.close();
  await Promise.all(back);
  await ben.until("Ben's battle goes on", () => ben.state!.t > benWas + 1000);
  assert.equal(ben.closed, false);
  await ben.until("the answer to each tap", () => ben.taps === 1 && ben.acknowledged === 1, 1000);
  assert.ok(Math.max(...closedAt) - Math.min(...closedAt) > 150, "one after the other");
  assert.equal(two.server.health().battles, 6);
});

test("a server that is full lets another one hold the room; only when all are full nobody gets one", async () => {
  const one = await open({ maxRooms: 1, maxRoomsPerAddress: 9 });
  const two = await open({ maxRooms: 1, maxRoomsPerAddress: 9 }, one);
  await wait(200);
  const ana = plays(await create(one.port, lobby(1)));
  const ben = plays(await create(one.port, lobby(2)));
  const cleo = plays(await join(one.port, ben.room.room, "Cleo"));
  assert.deepEqual([one.server.health().rooms, two.server.health().rooms], [1, 1]);
  ready(ana, ben, cleo);
  await Promise.all([ben.until("a hit", () => ben.state?.seats[0].damage), cleo.until("a hit", () => cleo.state?.seats[1].damage)]);
  await wait(200);
  const dan = await Person.connect(one.port);
  dan.send({ type: "create", setup: lobby(1), name: "" });
  await dan.until("no room", () => dan.errors.length);
  assert.match(dan.errors[0], /All rooms are taken/);
  assert.match(await metrics(one.port), /^room_server_rooms_refused_total 1$/m);
});

for (const how of ["cut", "freeze"] as const) {
  test(`the store is away (${how}) and comes back empty: the battle goes on, and everybody finds it again`, async () => {
    const slow = { ...FAST, stepEveryMs: 75, awayMs: 600 };
    const one = await open({ room: slow });
    const two = await open({ room: slow }, one);
    const ana = plays(await create(one.port));
    const { room } = ana.room;
    const ben = plays(await join(two.port, room, "Ben"));
    ready(ana, ben);
    await ben.until("the fight", () => ben.state?.stage === "fight");
    one.line[how]();
    two.line[how]();
    await wait(how === "cut" ? 50 : 1500);
    assert.deepEqual([one.store.up, two.store.up], [false, false]);

    const t = ana.state!.t;
    for (const message of [{ type: "create", setup: lobby(1), name: "" }, { type: "join", room, name: "" }] as const) {
      const cleo = await Person.connect(two.port);
      cleo.send(message);
      await cleo.until("an answer", () => cleo.errors.length, 1000);
      assert.match(cleo.errors[0], LATER);
    }
    // A page that wants its seat back tries again by itself.
    const page = await Person.connect(two.port);
    page.send({ type: "rejoin", room, seatId: ben.room.seatId });
    await page.until("the end of the connection", () => page.closed, 1000);
    assert.deepEqual([page.code, page.errors], [1013, []]);
    // Whoever gets to the server that holds the room can play already.
    assert.match(await metrics(one.port), /^room_server_redis_up 0$/m);
    await wait(900);
    assert.ok(ana.state!.t > t + 3000, "the battle goes on");

    await forget(one, room);
    two.line.mend();
    await wait(100);
    one.line.mend();
    await ben.until("the same battle", () => Math.abs(ben.state!.t - ana.state!.t) < 500 && ben.room.ready.length, 3000);
    await wait(1000);
    assert.deepEqual([one.server.health().rooms, two.server.health().rooms], [1, 0]);
    const benHad = ben.state!.seats[1].damage;
    await ben.until("Ben plays himself", () => ben.state!.seats[1].damage > benHad && ben.acknowledged > 0);
    await Promise.all([ana.over(20_000), ben.over(20_000)]);
    assert.deepEqual(ben.state, ana.state);
  });
}

test("only the server of the room has lost the store: another one takes the room, and in the end there is one battle", async () => {
  const slow = { ...FAST, stepEveryMs: 100, awayMs: 3000 };
  const one = await open({ room: slow });
  const two = await open({ room: slow }, one);
  const ana = plays(await create(one.port));
  const ben = plays(await join(two.port, ana.room.room, "Ben"));
  ready(ana, ben);
  await ben.until("the fight", () => ben.state?.stage === "fight");
  one.line.cut();
  const [a, b] = [ana.state!.t, ben.state!.t];
  await ben.until("Ben's battle goes on", () => ben.state!.t > b + 2000);
  await ana.until("Ana's battle goes on", () => ana.state!.t > a + 2000);
  assert.deepEqual([one.server.health().rooms, two.server.health().rooms], [1, 1], "for as long as the break lasts");
  one.line.mend();
  await wait(700);
  assert.deepEqual([one.server.health().rooms, two.server.health().rooms], [0, 1]);
  assert.match(await metrics(two.port), /^room_server_battles_taken_over_total 1$/m);
  await Promise.all([ana.over(20_000), ben.over(20_000)]);
  assert.deepEqual(ana.state, ben.state);
});

test("the room is lost together with the store: people are told", async () => {
  const one = await open();
  const two = await open({}, one);
  const ana = await create(one.port);
  const ben = await join(two.port, ana.room.room, "Ben");
  two.line.cut();
  await one.server.kill();
  await forget(one, ana.room.room);
  two.line.mend();
  await ben.until("the end of the connection", () => ben.closed);
  assert.equal(ben.code, ENDED);
  assert.match(ben.reason, /not there any more/);
});

test("a server starts without Redis, answers, and does not fill its memory", async () => {
  const store = new RedisStore(new Redis(1, "127.0.0.1", REDIS_OPTIONS));
  const server = new RoomServer(store, data, { port: 0 });
  const port = await server.listen();
  const ana = await Person.connect(port);
  ana.send({ type: "create", setup: lobby(1), name: "" });
  await ana.until("an answer", () => ana.errors.length, 1000);
  assert.match(ana.errors[0], LATER);
  const health = await fetch(`http://127.0.0.1:${port}/health`);
  assert.equal(health.status, 200);
  assert.equal((await health.json()).store, false);
  await assert.rejects(store.publish("a", "b"), /away/);
  await server.close();
  await store.close();
});

test("a room of another version: the people keep seats and teams, the battle can be started again", async () => {
  const one = await open();
  const ana = await create(one.port);
  ready(ana);
  await ana.until("the battle", () => ana.state);
  const battle = Room.open("X", lobby(2), data, { ...ROOM_OPTIONS }, () => {}, Date.now());
  battle.handle("c", { type: "join", room: "X", name: "Zoe" }, Date.now());
  battle.handle("c", { type: "ready", ready: true }, Date.now());
  const saved = JSON.parse(battle.record());
  assert.ok(saved.battle);

  const [code, broken] = [newCode(), newCode()];
  assert.equal(await one.store.create(code, "gone", JSON.stringify({ ...saved, v: 999, battle: { other: 1 } }), 5000), true);
  assert.equal(await one.store.create(broken, "gone", JSON.stringify({ v: 999, people: [] }), 5000), true);
  const zoe = await Person.connect(one.port);
  zoe.send({ type: "rejoin", room: code, seatId: saved.sitters[0].seatId });
  await zoe.until("the lobby", () => zoe.room);
  assert.deepEqual([zoe.room.playing, zoe.room.you, zoe.room.setup.seats[0].name, zoe.room.setup.seats[0].team], [false, 0, "Zoe", saved.setup.seats[0].team]);
  ready(zoe);
  await zoe.until("a new battle", () => zoe.state);

  const dan = await Person.connect(one.port);
  dan.send({ type: "join", room: broken, name: "" });
  await dan.until("the end", () => dan.closed);
  assert.match(dan.reason, /updated/);
});

test("FORMAT in room.ts has to change whenever a saved room looks different", () => {
  const room = Room.open("X", lobby(1), data, { ...ROOM_OPTIONS }, () => {}, 0);
  room.handle("c", { type: "join", room: "X", name: "" }, 0);
  room.handle("c", { type: "ready", ready: true }, 0);
  const shape = (value: any): string => Array.isArray(value) ? `[${value.length ? shape(value[0]) : ""}]`
    : value && typeof value === "object" ? `{${Object.keys(value).sort().map((key) => `${key}:${shape(value[key])}`).join(",")}}` : typeof value === "object" ? "null" : typeof value;
  const { v, ...saved } = JSON.parse(room.record());
  assert.equal(`${v} ${createHash("sha256").update(shape(saved)).digest("hex").slice(0, 12)}`, "2 528a7ee30ec9", `Count FORMAT up, then write this here. It looks like ${shape(saved)}`);
});

test("the store: one holder at a time, and what is kept ends", async () => {
  const { store } = await open();
  const code = newCode();
  await store.alive("a", 200);
  assert.equal(await store.create(code, "a", "first", 2000), true);
  assert.equal(await store.create(code, "b", "other", 2000), false);
  assert.equal(await store.take(code, "b"), false);
  assert.equal(await store.keep(code, "b", "wrong", 2000), "lost");
  assert.equal(await store.keep(code, "a", "second", 2000), "kept");
  assert.equal(await store.keep(code, "a", null, 2000), "kept");
  assert.equal(await store.take(code, "a"), "second");
  await wait(300);
  assert.equal(await store.take(code, "b"), "second", "its server has not been heard of");
  assert.equal(await store.keep(code, "a", "late", 2000), "lost");
  await store.remove(code, "a");
  assert.equal(await store.exists(code), true, "only the holder can remove it");
  await store.alive("b", 2000);
  await store.handOver(code, "a", "wrong", 2000);
  assert.equal(await store.take(code, "a"), false);
  await store.handOver(code, "b", "third", 2000);
  assert.equal(await store.take(code, "a"), "third");
  assert.equal(await store.keep(code, "a", "short", 100), "kept");
  await wait(200);
  assert.equal(await store.exists(code), false);
  assert.equal(await store.take(code, "b"), null);
  assert.equal(await store.keep(code, "a", null, 2000), "missing");

  const heard: string[] = [];
  const stop = await store.subscribe(code, (text) => heard.push(text));
  await store.publish(code, "one");
  await wait(50);
  stop();
  await wait(50);
  await store.publish(code, "two");
  await wait(50);
  assert.deepEqual(heard, ["one"]);
});

});
