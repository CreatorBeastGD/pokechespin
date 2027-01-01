/** Bots with a server that answers, is late, or is not there. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { after, test } from "node:test";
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
    // The person on seat 0 does nothing.
    ({ battle, events } = step(battle, own));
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

test("after two seconds without an answer the rule plays; a server that is down is left in peace", async () => {
  const { battle, asked, bots } = await play(() => new Promise(() => {}), 60_000 / STEP_MS);
  assert.ok(damage(battle).slice(1).every((d) => d > 0));
  assert.ok(asked.length <= 8, `${asked.length} questions in a minute`);
  assert.equal(bots.count.answered, 0);
  const broken = await play(async () => { throw new Error("no"); }, 60_000 / STEP_MS);
  assert.ok(broken.asked.length <= 8);
  const nonsense = await play(async () => ({ hello: 1 }) as any, 60_000 / STEP_MS);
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

/** A bot server that answers with what `answer` makes of each list. */
async function botServer(answer: (battles: BotQuestion[], n: number) => { status?: number; body: unknown; afterMs?: number }) {
  const seen: { url?: string; at: number; battles: BotQuestion[] }[] = [];
  let open = 0, mostOpen = 0;
  const server = createServer(async (request, response) => {
    mostOpen = Math.max(mostOpen, ++open);
    let text = "";
    for await (const part of request) text += part;
    const { battles } = JSON.parse(text);
    seen.push({ url: request.url, at: Date.now(), battles });
    const { status = 200, body, afterMs = 0 } = answer(battles, seen.length);
    await new Promise((resolve) => setTimeout(resolve, afterMs));
    open--;
    response.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  after(() => server.close());
  return { address: `http://127.0.0.1:${(server.address() as AddressInfo).port}/`, seen, mostOpen: () => mostOpen };
}
const latios = createBattle(LOBBIES["Latios, 4 attackers"], data);
const question = (forMs: number): BotQuestion => ({ setup: latios.setup, state: latios.state, bots: [1], forMs });
const { signal } = new AbortController();
const echo = (battles: BotQuestion[]) => ({ body: { battles: battles.map((b) => ({ actions: [{ seat: 1, t: b.forMs, do: "fast" }] })) } });

test("all rooms ask with one request at a time, in the pace, and each gets its own answer", async () => {
  const server = await botServer((battles) => ({ ...echo(battles), afterMs: 150 }));
  const ask = askServer(server.address, 100);
  const first = ask(question(0), signal);
  await new Promise((resolve) => setTimeout(resolve, 50));
  const over = new AbortController();
  void ask(question(-1), over.signal).catch(() => {});
  over.abort();
  const others = Array.from({ length: 1200 }, (_, i) => ask(question(i + 1), signal));
  const answers = await Promise.all([first, ...others]);
  answers.forEach(({ actions: [action] }, i) => assert.ok("t" in action && action.t === i));
  assert.deepEqual(server.seen.map(({ url, battles }) => [url, battles.length]), [["/bots/actions", 1], ["/bots/actions", 1000], ["/bots/actions", 200]]);
  assert.deepEqual(server.seen[0].battles[0], JSON.parse(JSON.stringify(question(0))));
  assert.equal(server.mostOpen(), 1);
  assert.deepEqual(ask.count, { requests: 3, failed: 0 });
});

test("one battle without an answer does not trouble the others", async () => {
  const server = await botServer((battles) => ({ body: { battles: battles.map((b) => (b.forMs === 2 ? { message: "Unknown Pokémon" } : { actions: [] })) } }));
  const ask = askServer(server.address, 10);
  const all = await Promise.allSettled([1, 2, 3].map((n) => ask(question(n), signal)));
  assert.deepEqual(all.map((a) => a.status), ["fulfilled", "rejected", "fulfilled"]);
  assert.deepEqual(ask.count, { requests: 1, failed: 0 });
});

test("a server that fails is left in peace after three requests", async () => {
  const server = await botServer((battles, n) => (n === 1 ? { status: 503, body: {} } : n === 2 ? { body: { battles: [] } } : { ...echo(battles), afterMs: 1300 }));
  const ask = askServer(server.address, 10);
  await assert.rejects(ask(question(1), signal), /503/);
  await assert.rejects(ask(question(1), signal), /something else/);
  await assert.rejects(ask(question(1), signal), /timeout/);
  await assert.rejects(ask(question(1), signal), /left in peace/);
  assert.equal(server.seen.length, 3);
  assert.deepEqual(ask.count, { requests: 3, failed: 3 });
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
