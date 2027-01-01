/** Rooms over real WebSockets. */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Ask } from "../../lib/multiplayer/bots";
import { MAX_ENTRANCE_MS, MAX_TURN_MS, STEP_MS } from "../../lib/multiplayer/types";
import { BLISSEY, CINDERACE, CRYOGONAL, META, seat, setup, TOXTRICITY } from "./battles";
import { Person } from "./people";
import { create, FAST, join, lobby, open, plays, ready, TEAM } from "./rooms";

test("two people play together, bots take the other seats", async () => {
  const { port } = await open();
  const ana = plays(await create(port));
  assert.match(ana.room.room, /^[A-Z2-9]{8}$/);
  assert.equal(ana.room.setup.seed, 0, "nobody is told the seed");
  const ben = plays(await join(port, ana.room.room.toLowerCase(), "Ben"));
  await ana.until("Ben's name", (p) => p.room.setup.seats[1].name === "Ben");
  assert.deepEqual([ana.room.you, ben.room.you], [0, 1]);
  assert.notEqual(ana.room.seatId, ben.room.seatId);

  ready(ana);
  await ben.until("Ana is ready", (p) => p.room.ready[0]);
  assert.equal(ben.state, null, "the battle waits for everybody");
  ready(ben);
  await Promise.all([ana.over(), ben.over()]);
  assert.equal(ana.state!.stage, "won");
  assert.deepEqual(ana.state, ben.state, "both see the same");
  assert.ok(ana.state!.seats.every((s) => s.damage > 0));
  assert.ok(ana.acknowledged > 0);
  assert.notEqual(ana.room.setup.seed, 0, "after the battle the seed is known");

  ana.send({ type: "again", newSeed: false });
  await ben.until("the lobby", (p) => !p.room.playing && p.room.ready[0] && !p.room.ready[1]);
  const before = ben.events.length;
  ready(ben);
  await ben.until("another battle", (p) => p.events.length > before && p.room.playing);
  await ben.over();
});

test("four people, and a fifth finds no seat", async () => {
  const { port } = await open();
  const ana = await create(port, lobby(4));
  const others = [];
  for (const name of ["Ben", "Cleo", "Dan"]) others.push(await join(port, ana.room.room, name));
  const late = await join(port, ana.room.room, "Eve");
  assert.deepEqual(late.errors, ["The room is full."]);
  const all = [ana, ...others].map(plays);
  ready(...all);
  await Promise.all(all.map((p) => p.over()));
  for (const person of all) assert.deepEqual(person.state, ana.state);
  assert.deepEqual(all.map((p) => p.room.you), [0, 1, 2, 3]);
});

test("a tap shows in the state, a wrong one is told only to the one who tried", async () => {
  const { port } = await open({ room: { ...FAST, stepEveryMs: 100 } });
  const ana = await create(port);
  const ben = await join(port, ana.room.room, "Ben");
  ready(ana, ben);
  await ana.until("the fight", (p) => p.state?.stage === "fight");
  ana.tap({ do: "charged" });
  await ana.until("the answer", (p) => p.events.some((e) => e.kind === "rejected" && e.seat === 0 && e.why === "energy"));
  assert.equal(ana.acknowledged, 1);
  ana.tap({ do: "fast" });
  await ben.until("Ana's attack", (p) => p.state!.seats[0].move?.kind === "fast");
  assert.ok(!ben.events.some((e) => e.kind === "rejected"));
});

test("whoever comes back within a minute has the seat again", async () => {
  const { port } = await open({ room: { ...FAST, stepEveryMs: 50 } });
  const ana = await create(port);
  const ben = await join(port, ana.room.room, "Ben");
  ready(ana, ben);
  await ben.until("the fight", (p) => p.state?.stage === "fight");
  const { room, seatId } = ben.room;
  ben.lose();
  await ana.until("a bot for Ben", (p) => p.room.setup.seats[1].bot);
  assert.equal(ana.room.setup.seats[1].name, "Ben", "the seat is still his");
  const damage = ana.state!.seats[1].damage;
  await ana.until("the bot fights", (p) => p.state!.seats[1].damage > damage);

  const again = await Person.connect(port);
  again.send({ type: "rejoin", room, seatId });
  await again.until("the battle", (p) => p.state);
  assert.equal(again.room.you, 1);
  assert.equal(again.wholeStates, 1);
  await ana.until("Ben is back", (p) => !p.room.setup.seats[1].bot);

  again.lose();
  await ana.until("the seat is free", (p) => p.room.setup.seats[1].name === "");
  const late = await Person.connect(port);
  late.send({ type: "rejoin", room, seatId });
  await late.until("the answer", (p) => p.errors.length);
  assert.deepEqual(late.errors, ["Your seat is not there any more."]);
});

test("who leaves gives the seat to a bot at once, and somebody else can take it", async () => {
  const { port } = await open({ room: { ...FAST, stepEveryMs: 50 } });
  const ana = await create(port);
  const ben = await join(port, ana.room.room, "Ben");
  ready(ana, ben);
  await ben.until("the fight", (p) => p.state?.stage === "fight");
  ben.send({ type: "leave" });
  await ana.until("the seat is free", (p) => p.room.setup.seats[1].name === "" && p.room.setup.seats[1].bot);
  const cleo = await join(port, ana.room.room, "Cleo");
  await cleo.until("the battle that is going on", (p) => p.state);
  assert.equal(cleo.room.you, 1);
});

test("who does not choose in the Max phase gets Max attack", async () => {
  const { port } = await open();
  const ana = await create(port, setup(...TOXTRICITY, [seat(TEAM, { bot: false })]));
  ana.play = (p) => { if (p.state!.stage === "fight" && p.state!.t === 0) p.tap({ do: "fast", hold: true }); };
  ready(ana);
  await ana.until("the fight", (p) => p.state?.stage === "fight");
  ana.tap({ do: "fast", hold: true });
  await ana.until("the Max phase", (p) => p.state!.stage === "max");
  const started = Date.now();
  await ana.until("the fight goes on", (p) => p.state!.stage === "fight");
  assert.ok(Date.now() - started >= 0.9 * ((MAX_ENTRANCE_MS + 3 * MAX_TURN_MS) / STEP_MS) * FAST.stepEveryMs, "there was time to choose");
  assert.equal(ana.events.filter((e) => e.kind === "hit" && e.move.startsWith("MAX_")).length, 3);
});

test("teams can be changed in the lobby, not in the battle, and only to real ones", async () => {
  const { port } = await open({ room: { ...FAST, stepEveryMs: 100 } });
  const ana = await create(port, lobby(1));
  const team = lobby(1).seats[0].team;
  ready(ana);
  await ana.until("the battle", (p) => p.room.playing);
  ana.send({ type: "team", team });
  await ana.until("no", (p) => p.errors.length === 1);
  const ben = await create(port, lobby(1), "Ben");
  ben.send({ type: "team", team: [team[1]] });
  await ben.until("the new team", (p) => p.room.setup.seats[0].team.length === 1);
  ben.send({ type: "team", team: [{ ...team[0], pokemonId: "MISSINGNO" }] });
  await ben.until("no", (p) => p.errors.length);
  assert.match(ben.errors[0], /Unknown Pokémon/);
});

test("the bots of a room ask the server, all together", async () => {
  const questions: Parameters<Ask>[0][] = [];
  const ask: Ask = async (question) => {
    questions.push(structuredClone(question));
    return { actions: question.bots.map((seat) => ({ seat, t: question.state.t, do: "fast", hold: true })) };
  };
  const { port } = await open({ room: { ...FAST, stepEveryMs: 100, ask } });
  const ana = await create(port, setup(...CRYOGONAL, [seat([CINDERACE, META, BLISSEY], { bot: false }), seat([CINDERACE, META, BLISSEY]), seat([CINDERACE, META, BLISSEY])]));
  ready(ana);
  await ana.until("the bots fight", (p) => p.state && p.state.seats[1].damage > 0 && p.state.seats[2].damage > 0);
  assert.deepEqual(questions[0].bots, [1, 2]);
  assert.equal(questions[0].setup.seed, 0);
  assert.equal(questions[0].setup.seats[0].name, "", "names stay here");
});
