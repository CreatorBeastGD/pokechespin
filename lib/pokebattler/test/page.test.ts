import assert from "node:assert/strict";
import { test } from "node:test";
import { ownRaidSummary } from "../page";

const lost = { time: 300_000, attackerDamage: 11_250, attackerFaints: 9, neededRelobbies: 1, success: false };

test("a lost raid: the damage in time, and an estimate of the time to win", () => {
  const s = ownRaidSummary(lost, "raid-t5", 1);
  assert.deepEqual([s.winRatio, s.bossHp, s.damage, s.timeToWinMs, s.deaths], [0, 15_000, 11_250, 400_000, 12]);
});

test("a won raid: the numbers as they are", () => {
  const s = ownRaidSummary({ ...lost, attackerDamage: 15_004, time: 290_000, success: true }, "raid-t5", 2);
  assert.deepEqual([s.winRatio, s.damage, s.timeToWinMs, s.deaths, s.relobbies], [1, 15_000, 290_000, 9, 1]);
});
