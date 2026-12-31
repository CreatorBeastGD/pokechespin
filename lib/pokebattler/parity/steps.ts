/**
 * Two battles of the same raid, step by step: the request, the damage of each hit, the energy, the
 * time of each action, then the averages. The first step that differs is the finding; the later
 * ones mostly follow from it.
 */
import { RAID_TIERS, type ServerResult } from "../mapping";
import type { RaidInput } from "../types";
import { ownBossHp, ownPokemonHp, type OwnBattle, type Page } from "./pages";

export const STEPS = ["request", "damage", "energy", "timing", "result"] as const;
export type Step = (typeof STEPS)[number];

/** One line of a battle, the same for both sides. */
export type Hit = {
  kind: "own" | "boss" | "faint" | "relobby" | "dodge" | "enraged" | "subdued";
  at: number;
  slot: number;
  move: string;
  damage: number;
  energy: number;
  /** With the double damage of Party Power. */
  party?: boolean;
};

export type Battle = { hits: Hit[]; pokemonHp: number[]; bossHp: number };

export type Averages = {
  /** Until the boss has fainted, however long that takes. */
  timeMs: number;
  wins: number;
  /** Fainted Pokémon in that time. */
  deaths: number;
  battles: number;
  /** Standard error of `timeMs`; 0 where it is not known. */
  timeError: number;
};

const plain = (move: string) => move.replace(/_PLUS_1$/, "_PLUS");

export function ownBattle(page: Page, battle: OwnBattle): Battle {
  const hits: Hit[] = [];
  let slot = 0;
  let last: any = null;
  for (const e of battle.battleLog as any[]) {
    // Every trainer does the same at the same moment, one line each: keep the first trainer's.
    const copy = last && (e.move || e.dodge) && e.turn === last.turn && e.attacker === last.attacker && e.move === last.move && e.dodge === last.dodge;
    last = e;
    if (copy) continue;
    if (e.currentAttackerIndex !== undefined) slot = e.currentAttackerIndex;
    const hit = { at: e.turn as number, slot, move: plain(e.move ?? ""), damage: e.damage ?? 0, energy: e.energy ?? 0, party: e.partypower === true };
    if (e.enraged) hits.push({ ...hit, kind: "enraged" });
    else if (e.subdued) hits.push({ ...hit, kind: "subdued" });
    else if (e.dodge) hits.push({ ...hit, kind: "dodge" });
    else if (e.attacker === "attacker" && e.relobby !== undefined) hits.push({ ...hit, kind: e.relobby ? "relobby" : "faint" });
    else if (e.move) hits.push({ ...hit, kind: e.attacker === "attacker" ? "own" : "boss" });
  }
  const first = (battle.battleLog as any[]).find((e) => e.attacker === "attacker" && e.health);
  return { hits, pokemonHp: ownPokemonHp(page), bossHp: first?.health ?? ownBossHp(page) };
}

const isBoss = (c?: { type?: string }) => c?.type === "COMBATANT_DEFENDER";

/** The first trainer's view of the server's typical battle. */
export function serverBattle(input: RaidInput, result: ServerResult): Battle {
  const hits: Hit[] = [];
  const mine = (result.combatants ?? []).filter((c) => !isBoss(c.combatantInfo) && (c.combatantInfo?.group ?? 0) === 0);
  const boss = (result.combatants ?? []).find((c) => isBoss(c.combatantInfo));
  const bossHp = boss?.maxHp ?? 0;
  const ids = input.team.pokemon.map((p) => p.pokemonId);
  // In a Super Mega Raid the server brings the Mega in last: back to the places of the page.
  const place = (slot: number) => {
    const id = mine.find((c) => (c.combatantInfo?.index ?? 0) === slot)?.pokemon;
    return !id || ids[slot] === id ? slot : ids.indexOf(id);
  };
  const calmAt = input.raidMode.endsWith("shadow") ? 0.15 : 0;
  let left = bossHp;
  let enraged = false;
  let party = false;
  for (const e of result.combatResult ?? []) {
    const fromBoss = isBoss(e.attacker);
    const who = fromBoss ? e.defender : e.attacker;
    if (!fromBoss) left -= e.damage ?? 0;
    if ((who?.group ?? 0) !== 0) continue;
    const move = e.attackMove ?? "";
    const hit = { at: e.currentTime ?? 0, slot: place(who?.index ?? 0), move: plain(move), damage: e.damage ?? 0, energy: e.energy ?? 0 };
    if (move === "PARTY_POWER") {
      party = true;
      continue;
    }
    if (party && !fromBoss && !move.endsWith("_FAST") && (e.damage ?? 0) > 0) {
      Object.assign(hit, { party });
      party = false;
    }
    if (move === "SHADOW_ENRAGE") hits.push({ ...hit, kind: "enraged" });
    else if (move === "SHADOW_SUPPRESS") hits.push({ ...hit, kind: "subdued" });
    else if (move === "DODGE") hits.push({ ...hit, kind: "dodge" });
    else if (move === "REVIVE") hits.push({ ...hit, kind: "faint" });
    else if (move === "REJOIN") hits.push({ ...hit, kind: "relobby" });
    else hits.push({ ...hit, kind: fromBoss ? "boss" : "own" });
    if (move === "SHADOW_ENRAGE") enraged = true;
    // The server calms the boss at 15 % without a line in the log.
    if (enraged && left > 0 && left < calmAt * bossHp) {
      enraged = false;
      hits.push({ ...hit, damage: 0, kind: "subdued" });
    }
  }
  return {
    hits,
    pokemonHp: ids.map((_, slot) => mine.find((c) => place(c.combatantInfo?.index ?? 0) === slot)?.maxHp ?? 0),
    bossHp,
  };
}

export function ownAverages(page: Page, battles: OwnBattle[]): Averages {
  const limit = RAID_TIERS[page.raidMode].seconds * 1000;
  const times = battles.map((b) => b.time);
  const timeMs = mean(times);
  const variance = mean(times.map((t) => (t - timeMs) ** 2));
  return {
    timeMs,
    wins: battles.filter((b) => b.time < limit).length / battles.length,
    deaths: mean(battles.map((b) => b.attackerFaints)),
    battles: battles.length,
    timeError: Math.sqrt(variance / battles.length),
  };
}

export function serverAverages(result: ServerResult, trainers = 1): Averages {
  const won = result.winRatio === 1;
  // The estimates are for one trainer who does it alone.
  return {
    timeMs: (won ? result.totalCombatTime : (result.effectiveCombatTime ?? 0) / trainers) ?? 0,
    wins: result.winRatio ?? 0,
    deaths: (won ? result.deaths : (result.effectiveDeaths ?? 0) / trainers) ?? 0,
    battles: result.numSims ?? 0,
    timeError: 0,
  };
}

const mean = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);
function usual(values: number[]): number {
  const count = (v: number) => values.filter((x) => x === v).length;
  return [...new Set(values)].reduce((best, v) => (count(v) > count(best) ? v : best));
}

export type Difference = {
  step: Step;
  /** What differs, without names and numbers of this one raid, so that the same rule is one group. */
  what: string;
  pokechespin: number | string;
  pokebattler: number | string;
  /** Pokebattler against PokéChespin, 0.1 = 10 % more. `null` when there is no such number. */
  size: number | null;
};

/** Damage per place, move and state of the boss: `own/0/SURF/enraged` → the damages seen. */
function damages(battle: Battle): Map<string, number[]> {
  const seen = new Map<string, number[]>();
  let state = "calm";
  let dodged = false;
  for (const hit of battle.hits) {
    if (hit.kind === "enraged") state = "enraged";
    if (hit.kind === "subdued") state = "calm";
    if (hit.kind === "dodge") dodged = true;
    if (hit.kind !== "own" && hit.kind !== "boss") continue;
    if (hit.damage <= 0) continue; // a hit on a Pokémon that has just fainted
    const key = [hit.kind, hit.slot, hit.move, state, hit.kind === "boss" && dodged && !hit.move.endsWith("_FAST") ? "dodged" : hit.party ? "Party Power" : "full"].join("/");
    if (hit.kind === "boss") dodged = false;
    seen.set(key, [...(seen.get(key) ?? []), hit.damage]);
  }
  return seen;
}

/** Energy of a fast attack: what is left between two own hits with no hit of the boss between them. */
function fastEnergy(battle: Battle): Map<string, number> {
  const seen = new Map<string, number>();
  battle.hits.forEach((hit, i) => {
    const before = battle.hits[i - 1];
    if (hit.kind === "own" && before?.kind === "own" && hit.slot === before.slot && hit.move.endsWith("_FAST") && hit.energy < 100 && !seen.has(hit.move)) {
      seen.set(hit.move, hit.energy - before.energy);
    }
  });
  return seen;
}

/** Energy from being hit, per point of damage. */
function energyPerDamage(battle: Battle): number | null {
  const fast = fastEnergy(battle);
  let energy = 0;
  let damage = 0;
  for (let i = 1; i < battle.hits.length - 1; i++) {
    const [before, hit, after] = [battle.hits[i - 1], battle.hits[i], battle.hits[i + 1]];
    if (hit.kind !== "boss" || before.kind !== "own" || after.kind !== "own" || before.slot !== after.slot) continue;
    if (!after.move.endsWith("_FAST") || !fast.has(after.move) || after.energy >= 100) continue;
    energy += after.energy - before.energy - (fast.get(after.move) ?? 0);
    damage += hit.damage;
  }
  return damage >= 20 ? energy / damage : null;
}

const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

/** Milliseconds from one action to the next, for each kind of pair. */
function timings(battle: Battle): Map<string, number[]> {
  const seen = new Map<string, number[]>();
  const add = (key: string, value: number) => seen.set(key, [...(seen.get(key) ?? []), value]);
  const own = battle.hits.filter((h) => h.kind === "own");
  if (own[0]) add("first own hit", own[0].at);
  let lastOwn: Hit | null = null;
  let lastBoss: Hit | null = null;
  let dodged = false;
  let gone: Hit | null = null;
  for (const hit of battle.hits) {
    if (hit.kind === "dodge") dodged = true;
    // Counted from the faint: the server lists the relobby one second after it.
    if (hit.kind === "faint" || hit.kind === "relobby") gone = hit.kind === "relobby" && gone ? { ...hit, at: gone.at } : (gone ?? hit);
    if (hit.kind === "own") {
      const kind = hit.move.endsWith("_FAST") ? "fast" : "charged";
      if (gone) {
        if (kind === "fast") add(gone.kind === "faint" ? "faint to next fast hit" : "relobby to next fast hit", hit.at - gone.at);
      } else if (lastOwn && !dodged) {
        add(`${lastOwn.move.endsWith("_FAST") ? "fast" : "charged"} to ${kind} (${lastOwn.move} > ${hit.move})`, hit.at - lastOwn.at);
      }
      lastOwn = hit;
      dodged = false;
      gone = null;
    }
    if (hit.kind === "boss") {
      if (lastBoss && lastBoss.move === hit.move && hit.move.endsWith("_FAST")) add("boss fast to fast", hit.at - lastBoss.at);
      lastBoss = hit;
    }
  }
  return seen;
}

const generic = (key: string) => key.replace(/ \(.*\)$/, "");
const relative = (own: number, server: number) => (own ? server / own - 1 : null);

/** All differences of one raid, in the order of the steps. An empty list: the same battle. */
export function compare(
  page: Page,
  own: { battle: Battle; averages: Averages },
  server: { battle: Battle; averages: Averages },
): Difference[] {
  const found: Difference[] = [];
  const differs = (step: Step, what: string, a: number, b: number) => found.push({ step, what, pokechespin: a, pokebattler: b, size: relative(a, b) });

  // 1. The request: does the server play this raid with these Pokémon?
  if (own.battle.bossHp !== server.battle.bossHp) differs("request", "HP of the boss", own.battle.bossHp, server.battle.bossHp);
  own.battle.pokemonHp.forEach((hp, slot) => {
    const theirs = server.battle.pokemonHp[slot];
    // 0: it never came in.
    if (theirs && theirs !== hp) differs("request", "HP of a Pokémon", hp, theirs);
  });

  // 2. The damage of each hit.
  const [a, b] = [damages(own.battle), damages(server.battle)];
  for (const [key, values] of a) {
    const theirs = b.get(key);
    if (!theirs) continue; // did not happen in the one battle the server describes
    const [kind, , move, state, how] = key.split("/");
    // The usual value: a hit on its way while the boss changes its state has the other one.
    const [x, y] = [usual(values), usual(theirs)];
    if (x !== y) differs("damage", `${kind === "own" ? "own" : "boss"} ${move.endsWith("_FAST") ? "fast" : "charged"} hit, boss ${state}${how === "full" ? "" : `, ${how}`}`, x, y);
  }
  const states = (battle: Battle) => ["enraged", "subdued"].filter((k) => battle.hits.some((h) => h.kind === k)).join(" and ") || "never enraged";
  if (states(own.battle) !== states(server.battle)) {
    found.push({ step: "damage", what: "state of the boss", pokechespin: states(own.battle), pokebattler: states(server.battle), size: null });
  }

  // 3. The energy.
  const theirFast = fastEnergy(server.battle);
  for (const [move, energy] of fastEnergy(own.battle)) {
    const other = theirFast.get(move);
    if (other !== undefined && other !== energy) differs("energy", "of a fast attack", energy, other);
  }
  const [perOwn, perServer] = [energyPerDamage(own.battle), energyPerDamage(server.battle)];
  if (perOwn !== null && perServer !== null && Math.abs(perOwn - perServer) > 0.1) differs("energy", "per HP lost", perOwn, perServer);

  // 4. The times.
  const theirTimes = timings(server.battle);
  for (const [key, values] of timings(own.battle)) {
    const others = theirTimes.get(key);
    if (!others) continue;
    if (key === "boss fast to fast") {
      // Random on both sides: compare the averages, once there are enough of them.
      if (values.length >= 12 && others.length >= 12 && Math.abs(mean(values) - mean(others)) > 200) differs("timing", key, mean(values), mean(others));
    } else if (Math.abs(median(values) - median(others)) > 20) {
      differs("timing", generic(key), median(values), median(others));
    }
  }

  // 5. The result: averages over all battles, with room for the chance in both.
  const { averages: x } = own;
  const { averages: y } = server;
  if (Math.abs(x.timeMs - y.timeMs) > Math.max(0.03 * x.timeMs, 3 * x.timeError)) differs("result", "time to win", x.timeMs, y.timeMs);
  if (Math.abs(x.deaths - y.deaths) > Math.max(1, 0.05 * x.deaths)) differs("result", "fainted Pokémon", x.deaths, y.deaths);
  if (Math.abs(x.wins - y.wins) > 0.25) differs("result", "share of battles won", x.wins, y.wins);
  // The same rule shows on every Pokémon of the team: one line for it, with the largest difference.
  const lines = new Map<string, Difference>();
  for (const d of found) {
    const key = `${d.step} ${d.what}`;
    const seen = lines.get(key);
    if (!seen || Math.abs(d.size ?? 0) > Math.abs(seen.size ?? 0)) lines.set(key, d);
  }
  return [...lines.values()];
}

/** The first step that differs explains the raid. */
export const firstStep = (differences: Difference[]): Step | null => STEPS.find((step) => differences.some((d) => d.step === step)) ?? null;
