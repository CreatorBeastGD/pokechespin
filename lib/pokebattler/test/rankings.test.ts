import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { PokebattlerError, forgetAnswers } from "../client";
import { UnsupportedError } from "../mapping";
import { forgetRaidsFeed, maxRanking, toMaxRanking, toMaxRankingPath, toOwnName, type MaxRankingInput } from "../rankings";

const input: MaxRankingInput = { pokemonId: "ZAPDOS", raidMode: "raid-t5-dmax", weather: "EXTREME", level: 40, dynamaxCannon: false, pokebox: false };
const feed = {
  tiers: [
    { tier: "RAID_LEVEL_5", info: { guessTier: "RAID_LEVEL_5" }, raids: [{ pokemon: "MEWTWO" }] },
    { tier: "RAID_LEVEL_5_MAX_LEGACY", info: { guessTier: "RAID_LEVEL_5_MAX" }, raids: [{ pokemon: "ZAPDOS", bossStats: { hp: 20000, cpm: 0.8 } }] },
  ],
};
const counter = (pokemonId: string, move2: string, result = {}) => ({ pokemonId, byMove: [{ move1: "WORSE_FAST", result: {} }, { move1: "BEST_FAST", move2, result }] });
const ranking = { attackers: [{ pokemonId: "ZAPDOS", randomMove: { defenders: [counter("SECOND", "MOVE_NONE"), counter("FIRST", "SURF", { attackRating: 2, meterChargeRate: 1.5 })] } }] };

const realFetch = globalThis.fetch;
let asked: string[] = [];
function serve(answer: () => Response) {
  asked = [];
  globalThis.fetch = (async (url: unknown) => {
    asked.push(String(url));
    return String(url).endsWith("/raids") ? Response.json(feed) : answer();
  }) as typeof fetch;
}
const options = { kind: "test" };

beforeEach(() => {
  forgetAnswers();
  forgetRaidsFeed();
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

test("the address is exactly the one that is calculated in advance", () => {
  assert.equal(
    toMaxRankingPath(input, "TANK"),
    "raids/defenders/ZAPDOS/levels/RAID_LEVEL_5_MAX/attackers/levels/40/strategies/CINEMATIC_ATTACK_WHEN_POSSIBLE/DEFENSE_RANDOM_MC?sort=TANK&weatherCondition=NO_WEATHER&dodgeStrategy=DODGE_100&aggregation=AVERAGE&includeLegendary=true&includeShadow=true&attackerTypes=POKEMON_TYPE_ALL&adventureEffects=&numParty=1",
  );
});

test("what is not calculated in advance is not asked", async () => {
  serve(() => Response.json(ranking));
  const changes: Partial<MaxRankingInput>[] = [{ level: 50 }, { weather: "RAINY" }, { dynamaxCannon: true }, { pokebox: true }, { raidMode: "raid-custom-dmax" }];
  for (const change of changes) await assert.rejects(maxRanking("tanks", { ...input, ...change }, options), UnsupportedError);
  assert.deepEqual(asked, []);
  // In the list of bosses, but not at this difficulty, or only as an ordinary raid.
  await assert.rejects(maxRanking("tanks", { ...input, raidMode: "raid-t3-dmax" }, options), UnsupportedError);
  await assert.rejects(maxRanking("tanks", { ...input, pokemonId: "MEWTWO" }, options), UnsupportedError);
  assert.equal(asked.length, 1);
});

test("each list asks for its own order, best first, with the best moves", async () => {
  serve(() => Response.json(ranking));
  const list = await maxRanking("attackers", input, options);
  assert.deepEqual(list.map((p) => [p.rank, p.pokemonId, p.fastMove, p.chargedMove]), [[1, "FIRST", "BEST_FAST", "SURF"], [2, "SECOND", "BEST_FAST", null]]);
  assert.equal(list[0].maxDamagePerMinute, 4000);
  assert.equal(list[1].maxDamagePerMinute, 0);
  await maxRanking("tanks", input, options);
  await maxRanking("chargers", input, options);
  assert.deepEqual(asked.filter((a) => !a.endsWith("/raids")).map((a) => new URL(a).searchParams.get("sort")), ["ESTIMATOR", "TANK", "METER_CHARGE"]);
});

test("a busy server is asked once and not again by itself", async () => {
  for (const status of [429, 503, 504]) {
    forgetRaidsFeed();
    serve(() => new Response("", { status, headers: { "Retry-After": "1" } }));
    await assert.rejects(maxRanking("tanks", input, options), (e) => e instanceof PokebattlerError && e.kind === "busy");
    assert.equal(asked.length, 2);
  }
});

test("an answer without a ranking is an error, not an empty list", () => {
  for (const answer of [{}, { attackers: [] }, { attackers: [{ pokemonId: "ZAPDOS", randomMove: { defenders: [] } }] }]) {
    assert.throws(() => toMaxRanking(answer), PokebattlerError);
  }
});

test("Toxtricity has another name on the server", () => {
  assert.match(toMaxRankingPath({ ...input, pokemonId: "TOXTRICITY_GIGANTAMAX", raidMode: "raid-t6-gmax" }, "TANK"), /defenders\/TOXTRICITY_AMPED_GIGANTAMAX\/levels\/RAID_LEVEL_6_MAX\//);
  assert.equal(toOwnName("TOXTRICITY_AMPED_GIGANTAMAX"), "TOXTRICITY_GIGANTAMAX");
  assert.equal(toOwnName("ZAPDOS"), "ZAPDOS");
});
