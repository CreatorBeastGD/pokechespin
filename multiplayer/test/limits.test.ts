/** What strangers can do to the server, and what they cannot. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { WrongCodes, addressOf, household } from "../server/address";
import { ENDED } from "../server/server";
import { Person } from "./people";
import { create, join, lobby, open, ready } from "./rooms";

test("what strangers send cannot break anything", async () => {
  const { port, server } = await open({ messagesPerSecond: 5, messagesAtOnce: 12 });
  const ana = await create(port, lobby(1), "\u202e<b>Ana\u200b\u0000 " + "x".repeat(50));
  assert.equal(ana.room.setup.seats[0].name, "<b>Ana " + "x".repeat(13));
  for (const text of ["", "nonsense", "null", "[]", "{}", '{"type":"action"}', '{"type":"action","action":{"do":"swap","to":"__proto__"}}', '{"type":"__proto__"}']) ana.socket.send(text);
  await ana.until("two complaints", (p) => p.errors.length >= 2);
  for (let i = 0; i < 20; i++) ana.send({ type: "ready", ready: false });
  await ana.until("too many", (p) => p.errors.some((e) => /Too many/.test(e)));
  assert.equal(server.health().ok, true);

  const big = await Person.connect(port);
  big.socket.send("x".repeat(20_000));
  await big.until("the end of the connection", (p) => p.closed);

  const bad = await Person.connect(port);
  for (const change of [{ raidMode: "raid-t5" }, { weather: "constructor" }, { kind: "raid" }, { seats: [] }, { boss: null }] as any[]) {
    bad.send({ type: "create", setup: { ...lobby(1), ...change }, name: "" });
  }
  await bad.until("five times no", (p) => p.errors.length === 5);
  assert.equal(bad.room, undefined);

  const guess = await Person.connect(port);
  for (let i = 0; i < 5; i++) guess.send({ type: "join", room: "AAAAAAA" + "ABCDE"[i], name: "" });
  await guess.until("the end of guessing", (p) => p.closed);
});

test("rooms have a limit and end when nobody is there", async () => {
  const { port, server } = await open({ maxRooms: 1 });
  const ana = await create(port);
  const ben = await Person.connect(port);
  ben.send({ type: "create", setup: lobby(1), name: "Ben" });
  await ben.until("no", (p) => p.errors.length);
  assert.match(ben.errors[0], /All rooms are taken/);
  const { room } = ana.room;
  ana.close();
  await new Promise((resolve) => setTimeout(resolve, 1400));
  assert.equal(server.health().rooms, 0);
  const late = await join(port, room, "Ana");
  assert.match(late.errors[0], /no such room/);
  const health = await (await fetch(`http://127.0.0.1:${port}/health`)).json();
  assert.deepEqual(health, { ok: true, store: true, rooms: 0, battles: 0, connections: 2, bots: { asked: 0, answered: 0, failed: 0 } });
});

test("pages of every site may connect, or only those that are allowed", async () => {
  const any = await open();
  const pages = ["https://pokechespin.net", "https://pokechespin-git-main.vercel.app", "https://pokechespin.pokebattler.com", "http://localhost:3000"];
  for (const origin of pages) (await Person.connect(any.port, origin)).close();
  const some = await open({ origins: ["https://pokechespin.net", "https://*.vercel.app"] });
  for (const origin of pages.slice(0, 2)) (await Person.connect(some.port, origin)).close();
  for (const origin of [...pages.slice(2), "https://pokechespin.net.example.org", "https://example.org/.vercel.app"]) await assert.rejects(Person.connect(some.port, origin), /401/);
});

const from = (address: string) => ({ "cf-connecting-ip": address });
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const closed = (person: Person) => person.until("the end of the connection", (p) => p.closed);

test("an address is a household: IPv6 by its first half", () => {
  assert.equal(household("203.0.113.7"), "203.0.113.7");
  for (const same of ["::ffff:203.0.113.7", "::ffff:cb00:7107", "0:0:0:0:0:ffff:cb00:7107"]) assert.equal(household(same), "203.0.113.7");
  for (const same of ["2001:db8:1:2::1", "2001:DB8:1:2:ffff:1:2:3", "2001:0db8:0001:0002::", "2001:db8:1:2:3:4:5.6.7.8"]) assert.equal(household(same), "2001:db8:1:2::/64");
  assert.notEqual(household("2001:db8:1:3::1"), household("2001:db8:1:2::1"));
  assert.equal(household("::1"), "0:0:0:0::/64");
  assert.equal(household("fe80::1%en0"), "fe80:0:0:0::/64");
  for (const nothing of ["", undefined, "me", "1.2.3", "1.2.3.4:80", "__proto__"]) assert.equal(household(nothing), null);
});

test("the header counts only when it is trusted, and only when it holds an address", () => {
  const request = (headers: object) => ({ headers, socket: { remoteAddress: "10.0.0.1" } }) as any;
  assert.equal(addressOf(request(from("203.0.113.7")), ""), "10.0.0.1");
  assert.equal(addressOf(request(from("203.0.113.7")), "CF-Connecting-IP"), "203.0.113.7");
  assert.equal(addressOf(request({}), "CF-Connecting-IP"), "10.0.0.1");
  assert.equal(addressOf(request(from("nonsense")), "CF-Connecting-IP"), "10.0.0.1");
  assert.equal(addressOf(request({ "x-forwarded-for": "1.1.1.1, 203.0.113.7" }), "X-Forwarded-For"), "203.0.113.7");
});

test("connections from one address", async () => {
  const { port } = await open({ addressHeader: "CF-Connecting-IP", maxConnectionsPerAddress: 2 });
  const first = await Person.connect(port, undefined, from("2001:db8::1"));
  await Person.connect(port, undefined, from("2001:db8::2"));
  const third = await Person.connect(port, undefined, from("2001:db8::3"));
  await closed(third);
  assert.deepEqual([third.code, third.reason], [ENDED, "There are too many connections from your network."]);
  const other = await Person.connect(port, undefined, from("2001:db8:0:1::1"));
  first.close();
  await closed(first);
  await wait(50);
  const again = await Person.connect(port, undefined, from("2001:db8::3"));
  await wait(50);
  assert.deepEqual([other.closed, again.closed], [false, false]);
});

test("rooms from one address: one that everybody has left makes place for the next", async () => {
  const { port, server } = await open({ addressHeader: "CF-Connecting-IP", maxRoomsPerAddress: 2 });
  const make = async (address: string) => {
    const person = await Person.connect(port, undefined, from(address));
    person.send({ type: "create", setup: lobby(1), name: "" });
    await person.until("an answer", (p) => p.room || p.errors.length);
    return person;
  };
  const one = await make("203.0.113.7");
  await make("203.0.113.7");
  assert.match((await make("203.0.113.7")).errors[0], /too many open rooms/);
  assert.ok((await make("203.0.113.8")).room);
  one.send({ type: "leave" });
  await wait(50);
  assert.ok((await make("203.0.113.7")).room);
  assert.equal(server.health().rooms, 3);

  const many = await Promise.all(Array.from({ length: 6 }, () => Person.connect(port, undefined, from("203.0.113.9"))));
  many.forEach((p) => p.send({ type: "create", setup: lobby(1), name: "" }));
  await Promise.all(many.map((p) => p.until("an answer", () => p.room || p.errors.length)));
  assert.equal(many.filter((p) => p.room).length, 2, "also when all ask at once");
});

test("wrong codes from one address, over many connections; the same one again is no guess", async () => {
  const { port } = await open({ addressHeader: "CF-Connecting-IP", maxWrongCodesPerAddress: 3, wrongCodesMs: 300 });
  const ana = await create(port);
  const attempt = async (room: string, address: string) => {
    const person = await Person.connect(port, undefined, from(address));
    person.send({ type: "join", room, name: "" });
    await person.until("an answer", (p) => p.room || p.errors.length);
    return person.errors[0] ?? "in";
  };
  for (let i = 0; i < 5; i++) assert.match(await attempt("AAAAAAAA", "203.0.113.7"), /no such room/);
  for (const code of ["AAAAAAAB", "AAAAAAAC"]) assert.match(await attempt(code, "203.0.113.7"), /no such room/);
  assert.match(await attempt("AAAAAAAD", "203.0.113.7"), /Too many wrong codes/);
  assert.match(await attempt(ana.room.room, "203.0.113.7"), /Too many wrong codes/, "a right code is not told either");
  assert.equal(await attempt(ana.room.room, "203.0.113.8"), "in");
  await wait(350);
  assert.equal(await attempt(ana.room.room, "203.0.113.7"), "in");
  const codes = new WrongCodes(1, 100);
  codes.add("a", "X", 0);
  codes.forget(100);
  assert.equal((codes as any).tried.size, 0, "addresses are forgotten");
});

test("whoever is in no room is not kept, whoever is in one is", async () => {
  const { port } = await open({ outsideMs: 300 });
  const idle = await Person.connect(port);
  const ana = await create(port);
  const ben = await join(port, ana.room.room, "Ben");
  await closed(idle);
  assert.deepEqual([idle.code, idle.reason, idle.errors], [ENDED, "", []], "without a word to the visitor");
  await wait(300);
  assert.deepEqual([ana.closed, ben.closed], [false, false]);
  ben.send({ type: "leave" });
  await closed(ben);
  assert.equal(ben.code, ENDED);
});

test("a room in which nobody does anything ends, but not during a battle", async () => {
  const one = await open({ room: { stepEveryMs: 100, idleMs: 800 } });
  const two = await open({ room: { stepEveryMs: 100, idleMs: 800 } }, one);
  const ana = await create(one.port);
  const ben = await join(two.port, ana.room.room, "Ben");
  await wait(500);
  ana.send({ type: "ready", ready: false });
  await wait(500);
  assert.deepEqual([ana.closed, ben.closed], [false, false], "a word keeps it open");
  await Promise.all([closed(ana), closed(ben)]);
  for (const person of [ana, ben]) {
    assert.equal(person.code, ENDED);
    assert.match(person.reason, /Nobody has done anything/);
  }
  assert.equal(one.server.health().rooms, 0);

  const cleo = await create(one.port, lobby(1));
  ready(cleo);
  await cleo.until("the battle", (p) => p.room.playing);
  await wait(1000);
  assert.equal(cleo.closed, false);
});

test("rooms and health under any path", async () => {
  const { port } = await open();
  const ana = await create(port, lobby(1), "Ana", "/rooms");
  assert.ok(ana.room);
  for (const path of ["/health", "/rooms/health", "/a/b/health?x=1"]) assert.equal((await fetch(`http://127.0.0.1:${port}${path}`)).status, 200);
  for (const path of ["/", "/rooms", "/healthy", "/rooms/metrics", "//metrics", "/metrics/", "/metrics?x"]) assert.equal((await fetch(`http://127.0.0.1:${port}${path}`)).status, 404);
});

test("metrics: few series, nothing about people", async () => {
  const { port } = await open({ maxConnectionsPerAddress: 1 });
  const ana = await create(port, lobby(1));
  await closed(await Person.connect(port));
  const text = await (await fetch(`http://127.0.0.1:${port}/metrics`)).text();
  const series = text.split("\n").filter((line) => line && !line.startsWith("#"));
  assert.ok(series.length <= 15, text);
  for (const line of series) assert.match(line, /^room_server_[a-z0-9_]+(\{reason="(full|address|page)"\})? [\d.e-]+$/);
  assert.ok(series.includes('room_server_connections_refused_total{reason="address"} 1'));
  assert.ok(series.includes("room_server_rooms 1"));
  assert.ok(!text.includes(ana.room.room) && !text.includes("127.0.0.1"));
});

test("addresses without limits, for our own measurements", async () => {
  const { port } = await open({ addressHeader: "CF-Connecting-IP", maxConnectionsPerAddress: 1, maxRoomsPerAddress: 1, unlimitedAddresses: ["2001:db8::7"] });
  const people = await Promise.all(Array.from({ length: 3 }, () => Person.connect(port, undefined, from("2001:db8::8"))));
  people.forEach((p) => p.send({ type: "create", setup: lobby(1), name: "" }));
  await Promise.all(people.map((p) => p.until("a room", () => p.room)));
});

test("a room ends at once when everybody has left it", async () => {
  const { port, server } = await open({ room: { emptyMs: 60_000, awayMs: 60_000 } });
  const ana = await create(port);
  const ben = await join(port, ana.room.room, "Ben");
  ana.send({ type: "leave" });
  await wait(100);
  assert.equal(server.health().rooms, 1);
  ben.send({ type: "leave" });
  await wait(100);
  assert.equal(server.health().rooms, 0);
});
