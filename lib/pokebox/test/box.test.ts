import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { PokebattlerError } from "../../pokebattler/client";
import { OwnerError, numberOf, readBox } from "../box";
import { cleanOwner, ownerFromQuery } from "../owner";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

/** Made-up answers by address; everything else is a 404. */
function serve(answers: Record<string, { status?: number; body?: unknown; retryAfter?: string }>) {
  const asked: { url: string; init?: RequestInit }[] = [];
  globalThis.fetch = (async (url: URL, init?: RequestInit) => {
    asked.push({ url: url.pathname + url.search, init });
    const answer = answers[url.pathname + url.search] ?? { status: 404, body: {} };
    return new Response(JSON.stringify(answer.body ?? {}), { status: answer.status ?? 200, headers: answer.retryAfter ? { "Retry-After": answer.retryAfter } : {} });
  }) as typeof fetch;
  return asked;
}

const kind = (expected: string) => (error: unknown) => (error instanceof OwnerError || error instanceof PokebattlerError) && error.kind === expected;

test("a number is read with one request, without cookie or token", async () => {
  const asked = serve({ "/profiles/42": { body: { trainer: { friendCode: "1" }, pokemon: [{ id: 1 }] } } });
  assert.deepEqual(await readBox(" 42 "), [{ id: 1 }]);
  assert.equal(asked.length, 1);
  assert.equal(asked[0].init?.credentials, "omit");
  assert.equal(asked[0].init?.headers, undefined);
});

test("a name is searched first, and written safely into the address", async () => {
  const asked = serve({
    "/profiles?search=Prof%26Oak&size=25": { body: { trainers: [{ name: "Prof&Oak2", userId: 1 }, { name: "prof&oak", userId: 7 }] } },
    "/profiles/7": { body: { pokemon: [] } },
  });
  assert.deepEqual(await readBox("Prof&Oak"), []);
  assert.deepEqual(asked.map((one) => one.url), ["/profiles?search=Prof%26Oak&size=25", "/profiles/7"]);
});

test("a name that only begins the same is somebody else", () => {
  assert.throws(() => numberOf("ash", [{ name: "Ashley", userId: 1 }, { discordName: "ash2", userId: 2 }]), kind("unknown"));
  assert.throws(() => numberOf("ash", [{ name: "Ash", userId: 1 }, { name: "ASH", userId: 2 }]), kind("several"));
  assert.equal(numberOf("ash", [{ discordName: "ash", userId: 2 }, { name: "Ash", userId: 1 }]), "1");
  assert.equal(numberOf("ash", [{ discordName: "Ash", userId: 2 }]), "2");
});

test("not found, busy and unreadable are told apart", async () => {
  serve({
    "/profiles/2": { status: 503, retryAfter: "120" },
    "/profiles/3": { status: 500 },
    "/profiles/4": { body: { pokemon: "?" } },
    "/profiles/5": { body: {} },
  });
  await assert.rejects(readBox("1"), kind("unknown"));
  await assert.rejects(readBox(""), kind("unknown"));
  await assert.rejects(readBox("2"), kind("busy"));
  await assert.rejects(readBox("3"), kind("broken"));
  await assert.rejects(readBox("4"), kind("broken"));
  assert.deepEqual(await readBox("5"), []);
});

test("?pokebox= takes only a number and always leaves the address", () => {
  assert.deepEqual(ownerFromQuery("?attacker1=MEW&pokebox=123"), { owner: "123", query: "?attacker1=MEW" });
  assert.deepEqual(ownerFromQuery("?pokebox=123"), { owner: "123", query: "" });
  for (const bad of ["", "ash", "1e3", "-1", "1".repeat(19)]) assert.deepEqual(ownerFromQuery(`?pokebox=${bad}`), { owner: null, query: "" });
  assert.deepEqual(ownerFromQuery("?weather=FOG"), { owner: null, query: "?weather=FOG" });
});

test("the owner is kept as typed, without spaces around it", () => {
  assert.equal(cleanOwner("  Prof Oak "), "Prof Oak");
  for (const nobody of [null, undefined, " ", "null", "undefined"]) assert.equal(cleanOwner(nobody), "");
});
