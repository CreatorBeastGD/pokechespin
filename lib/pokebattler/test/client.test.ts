import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { PokebattlerError, ask, cancel, forgetAnswers, isCancelled, retryAfterMs, sendPatiently, serverUrl } from "../client";

const realFetch = globalThis.fetch;
const forever = new AbortController().signal;
let calls = 0;

function answerWith(...responses: (() => Response)[]) {
  calls = 0;
  globalThis.fetch = (async (_url: unknown, init: RequestInit) => {
    const next = responses[Math.min(calls++, responses.length - 1)];
    if (init.signal?.aborted) throw new DOMException("", "AbortError");
    return next();
  }) as typeof fetch;
}

beforeEach(() => forgetAnswers());
afterEach(() => {
  globalThis.fetch = realFetch;
  mock.timers.reset();
});

test("Retry-After as seconds, as a date, missing or unreadable", () => {
  assert.equal(retryAfterMs("7"), 7000);
  assert.equal(retryAfterMs("Thu, 31 Dec 2026 10:00:05 GMT", Date.parse("2026-12-31T10:00:00Z")), 5000);
  assert.equal(retryAfterMs(null), null);
  assert.equal(retryAfterMs("soon"), null);
});

test("the address comes from the build and always ends with a slash", () => {
  const before = process.env.NEXT_PUBLIC_POKEBATTLER_API;
  process.env.NEXT_PUBLIC_POKEBATTLER_API = "https://example.org";
  assert.equal(serverUrl(), "https://example.org/");
  delete process.env.NEXT_PUBLIC_POKEBATTLER_API;
  assert.equal(serverUrl(), "https://fight.pokebattler.com/");
  if (before) process.env.NEXT_PUBLIC_POKEBATTLER_API = before;
});

test("a busy server is asked again only after the time it names", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  answerWith(() => new Response("", { status: 503, headers: { "Retry-After": "10" } }), () => new Response("{}"));
  const waits: number[] = [];
  const done = sendPatiently("x", {}, forever, (s) => waits.push(s));
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(waits, [10]);
  mock.timers.tick(9_999);
  await new Promise((r) => setImmediate(r));
  assert.equal(calls, 1);
  mock.timers.tick(1);
  assert.equal((await done).status, 200);
  assert.equal(calls, 2);
});

test("a server that wants a long pause is not waited for", async () => {
  answerWith(() => new Response("", { status: 429, headers: { "Retry-After": "600" } }));
  await assert.rejects(sendPatiently("x", {}, forever), (e) => e instanceof PokebattlerError && e.kind === "busy");
  assert.equal(calls, 1);
});

test("no network is said as such", async () => {
  globalThis.fetch = (async () => {
    throw new TypeError("Failed to fetch");
  }) as typeof fetch;
  await assert.rejects(sendPatiently("x", {}, forever), (e) => e instanceof PokebattlerError && e.kind === "offline");
});

test("an answer is kept, a failure is not", async () => {
  let runs = 0;
  const run = async () => ++runs;
  assert.equal(await ask("a", { kind: "k" }, run), 1);
  assert.equal(await ask("a", { kind: "k" }, run), 1);
  await assert.rejects(ask("b", { kind: "k" }, async () => { throw new Error("no"); }));
  assert.equal(await ask("b", { kind: "k" }, run), 2);
});

test("a new question cancels the running one of its kind, and only that", async () => {
  const slow = (signal: AbortSignal) => new Promise<string>((resolve, reject) => {
    signal.addEventListener("abort", () => reject(new DOMException("", "AbortError")));
    setTimeout(() => resolve("slow"), 20);
  });
  const first = ask("1", { kind: "raid" }, slow);
  const other = ask("2", { kind: "max" }, slow);
  const second = ask("3", { kind: "raid" }, slow);
  await assert.rejects(first, isCancelled);
  assert.equal(await other, "slow");
  assert.equal(await second, "slow");
  const third = ask("4", { kind: "raid" }, slow);
  cancel("raid");
  await assert.rejects(third, isCancelled);
});
