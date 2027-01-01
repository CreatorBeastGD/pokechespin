/** Bots with a server that answers, is late, or is not there. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { askServer, Bots, ownRule, type Ask } from "../../lib/multiplayer/bots";
import { createBattle, isOver, step, type Battle } from "../../lib/multiplayer/engine";
import { STEP_MS, type Action, type BattleEvent, type BotQuestion } from "../../lib/multiplayer/types";
import { data, LOBBIES } from "./battles";

/** Plays with a clock of its own: every step is 100 ms of real time. */
async function play(ask: Ask | null, steps: number, seed = 1) {
  let battle: Battle = createBattle({ ...LOBBIES["Raikou, 4 players with roles"], seed }, data);
  let now = 1_000_000;
  let events: BattleEvent[] = [];
  const all: BattleEvent[] = [];
  const actions: Action[] = [];
  const asked: { at: number; question: BotQuestion }[] = [];
  const bots = new Bots(ask && ((question, signal) => { asked.push({ at: now, question: structuredClone(question) }); return ask(question, signal); }), () => now);
  for (let i = 0; i < steps && !isOver(battle.state); i++) {
    const own = bots.actions(battle, [1, 2, 3], events);
    actions.push(...own);
    // The person on seat 0 does nothing but choose, so that the Max phase goes on.
    const { stage, maxPhase: phase, maxTurn } = battle.state;
    const person: Action[] = stage === "max" ? [{ seat: 0, phase, turn: maxTurn as 1, do: "maxAttack" }] : [];
    ({ battle, events } = step(battle, [...person, ...own]));
    all.push(...events);
    now += STEP_MS;
    await new Promise((resolve) => setImmediate(resolve));
  }
  return { battle, actions, asked, all, bots };
}
const damage = (battle: Battle) => battle.state.seats.map((s) => s.damage);

test("without a server the rule plays the whole battle", async () => {
  const { battle, all, actions } = await play(null, 10_000);
  assert.ok(isOver(battle.state));
  assert.ok(!actions.some((a) => a.seat === 0), "the seat of a person is left alone");
  assert.ok(damage(battle).slice(1).every((d) => d > 0));
  assert.ok(battle.state.seats.slice(1).some((s) => s.dodges > 0));
  const kinds = new Set(all.map((e) => e.kind));
  for (const kind of ["swap", "orb", "dodge", "phase"] as const) assert.ok(kinds.has(kind), kind);
});

test("the plan of the server is played when its time comes", async () => {
  const ask: Ask = async ({ state, bots }) => ({
    actions: state.stage === "max"
      ? bots.flatMap((seat) => [1, 2, 3].map((turn) => ({ seat, phase: state.maxPhase, turn: turn as 1, do: "maxAttack" as const })))
      : [...bots.map((seat) => ({ seat, t: state.t + 1000, do: "fast" as const })), { seat: 0, t: 0, do: "fast" as const }, { nonsense: true } as any],
  });
  const { actions, asked } = await play(ask, 60);
  assert.equal(asked[0].question.state.t, 0, "the first question comes with the fight");
  assert.deepEqual(asked[0].question.bots, [1, 2, 3]);
  const first = actions.filter((a) => a.seat === 1 && "t" in a && a.t === 1000);
  assert.equal(first.length, 1);
  assert.ok(actions.every((a) => a.seat > 0), "only for the bots");
});

test("one question at a time, half a second apart, also when a lot happens", async () => {
  const { asked, all, battle } = await play(async () => ({ actions: [] }), 3000);
  for (let i = 1; i < asked.length; i++) assert.ok(asked[i].at - asked[i - 1].at >= 500);
  assert.ok(all.some((e) => e.kind === "faint"), "nobody defends here");
  assert.ok(asked.some((a) => a.question.state.boss.next), "asked when an attack was announced");
  const faint = all.find((e) => e.kind === "faint")!;
  assert.ok(asked.some((a) => a.question.state.t >= faint.t && a.question.state.t <= faint.t + 1000), "asked after somebody has fainted");
  assert.ok(battle.state.t > 0);
});

test("after a second without an answer the rule plays; a server that is down is left in peace", async () => {
  const { battle, asked, bots } = await play(() => new Promise(() => {}), 600);
  assert.ok(damage(battle).slice(1).every((d) => d > 0));
  assert.ok(asked.length <= 8, `${asked.length} questions in a minute`);
  assert.equal(bots.count.answered, 0);
  const broken = await play(async () => { throw new Error("no"); }, 600);
  assert.ok(broken.asked.length <= 8);
  const nonsense = await play(async () => ({ hello: 1 }) as any, 600);
  assert.ok(damage(nonsense.battle).slice(1).every((d) => d > 0));
});

test("a late answer is not used", async () => {
  const late: Ask = ({ bots, state }) => new Promise((resolve) => setTimeout(() => resolve({ actions: bots.map((seat) => ({ seat, t: state.t, do: "charged2" })) }), 30));
  const { actions } = await play(late, 30);
  assert.ok(!actions.some((a) => a.do === "charged2"));
});

test("questions carry neither the seed nor names", async () => {
  const { asked } = await play(async () => ({ actions: [] }), 50, 12345);
  assert.equal(asked[0].question.setup.seed, 0);
  assert.ok(!JSON.stringify(asked[0].question).includes("12345"));
});

test("the question goes to /bots/actions", async () => {
  const seen: { url?: string; body: BotQuestion }[] = [];
  let status = 200;
  const server = createServer(async (request, response) => {
    let text = "";
    for await (const part of request) text += part;
    seen.push({ url: request.url, body: JSON.parse(text) });
    response.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify({ actions: [{ seat: 1, t: 0, do: "fast" }] }));
  });
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const ask = askServer(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`);
  const battle = createBattle(LOBBIES["Latios, 4 attackers"], data);
  const question: BotQuestion = { setup: battle.setup, state: battle.state, bots: [1], forMs: 5000 };
  assert.deepEqual(await ask(question, new AbortController().signal), { actions: [{ seat: 1, t: 0, do: "fast" }] });
  assert.deepEqual(seen[0], { url: "/bots/actions", body: JSON.parse(JSON.stringify(question)) });
  status = 404;
  await assert.rejects(ask(question, new AbortController().signal), /404/);
  server.close();
});

test("the rule does nothing impossible", () => {
  for (const [name, setup] of Object.entries(LOBBIES)) {
    for (let seed = 1; seed <= 5; seed++) {
      let battle = createBattle({ ...setup, seed }, data);
      while (!isOver(battle.state)) {
        const next = step(battle, setup.seats.flatMap((_, seat) => ownRule(battle, seat) ?? []));
        // "phase": somebody else has filled the Max meter in the same step.
        for (const e of next.events) assert.ok(e.kind !== "rejected" || e.why === "phase", `${name}: ${e.kind === "rejected" && e.why}`);
        battle = next.battle;
      }
    }
  }
});
