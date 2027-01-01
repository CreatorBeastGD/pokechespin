/** Several servers with the same rooms. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { newCode } from "../server/input";
import { BLISSEY, EXCA, META, RAIKOU, seat, setup } from "./battles";
import { Person } from "./people";
import { create, FAST, join, open, plays, ready } from "./rooms";

test("two servers, one store: people on both, and one goes on when the other stops", async () => {
  const one = await open({ room: { ...FAST, stepEveryMs: 6 } });
  const two = await open({ room: { ...FAST, stepEveryMs: 6, awayMs: 3000 } }, one);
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

test("the store: one holder at a time, and what is kept ends", async () => {
  const { store } = await open();
  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  const code = newCode();
  assert.equal(await store.create(code, "a", "first", 200, 2000), true);
  assert.equal(await store.create(code, "b", "other", 200, 2000), false);
  assert.equal(await store.hold(code, "b", 200), false);
  assert.equal(await store.hold(code, "a", 200), true);
  assert.equal(await store.save(code, "b", "wrong", 2000), false);
  assert.equal(await store.save(code, "a", "second", 2000), true);
  assert.equal(await store.load(code), "second");
  await store.release(code, "b");
  assert.equal(await store.hold(code, "b", 200), false, "only the holder can release");
  await wait(300);
  assert.equal(await store.save(code, "a", "late", 2000), false, "held too long ago");
  assert.equal(await store.hold(code, "b", 200), true);
  await store.remove(code, "a");
  assert.equal(await store.load(code), "second");
  assert.equal(await store.save(code, "b", "short", 100), true);
  await wait(200);
  assert.equal(await store.load(code), null);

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
