/**
 * Two Max battles, step by step: the request, the damage of each hit, the energy, the Max phases,
 * the times, then the averages. The first step that differs is the finding.
 */
import { Calculator } from "../../calculations";
import { PoGoAPI } from "../../PoGoAPI";
import { toMaxAnswer, toMaxLog, type MaxInput, type MaxLogEntry, type ServerMaxResult } from "../max";
import type { MaxPage } from "../max-page";
import { ownBoss } from "../max-page";
import type { OwnMaxBattle } from "./max-pages";

export const MAX_STEPS = ["request", "damage", "energy", "phases", "timing", "result"] as const;
export type MaxStep = (typeof MAX_STEPS)[number];
export type MaxDifference = { step: MaxStep; what: string; pokechespin: number; pokebattler: number };

type Kind = "own" | "max" | "boss" | "faint" | "dodge" | "orb" | "shield" | "heal" | "desperate" | "enraged";
type Hit = { kind: Kind; at: number; member: number; pokemon: string; move: string; damage: number; energy: number; strong: boolean };

const mean = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0);
const median = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];

/** This site's log says who was hit only for its own attacks, so hits of the boss have no Pokémon. */
function ownHits(battle: OwnMaxBattle): Hit[] {
  return toHits(battle.battleLog as MaxLogEntry[]);
}

function toHits(log: (MaxLogEntry & { tdo?: number })[]): Hit[] {
  let strong = false;
  const hits: Hit[] = [];
  for (const e of log) {
    const kind: Kind | null = e.desperate ? "desperate" : e.enraged ? "enraged" : e.dodge ? "dodge" : e.maxOrb ? "orb" : e.shield ? "shield" : e.heal ? "heal"
      : e.attacker === "attacker" && e.relobby === false ? "faint" : e.move ? (e.attacker === "defender" ? "boss" : e.dynamax ? "max" : "own") : null;
    if (kind === "desperate") strong = true;
    if (kind) hits.push({ kind, at: e.turn, member: e.member ?? 0, pokemon: e.attackerID?.pokemonId ?? "", move: e.move ?? "", damage: e.damage ?? 0, energy: e.energy ?? 0, strong });
  }
  return hits;
}

const joined = (maps: Map<string, number[]>[]) => {
  const all = new Map<string, number[]>();
  for (const m of maps) for (const [k, v] of m) all.set(k, [...(all.get(k) ?? []), ...v]);
  return all;
};

type Row = NonNullable<ServerMaxResult["combatResult"]>[number];

/** What this site's formulas give for the hits of the server's battle, with the arguments of `AdvancedSimulationDynamax`. */
function formulas(page: MaxPage, bossHp: number, data: { types: any[]; moves: any[] }) {
  const mode = page.raidMode;
  const custom = mode.startsWith("raid-custom");
  const bossStats = PoGoAPI.convertStats([40, 15, 15, 15], mode, page.defender.pokemonId).slice();
  if (custom) bossStats[0] = page.customBossCPM;
  const bossSide = [page.weather, false, false, 0];
  const multiplier = PoGoAPI.getDamageMultiplier(mode, page.defender.pokemonId);
  const attack = (member: number, slot: number, name: string): number | null => {
    const pokemon = page.attacker[member][slot];
    const [quick, charged, second] = [page.quickMove[member][slot], page.chargedMove[member][slot], page.secondChargedMove?.[member][slot]];
    let move = [quick, charged, second].find((m) => m?.moveId === name);
    if (!move && /^(G?MAX|BEHEMOTH)_/.test(name)) {
      const level = page.maxMoves[member][slot][0];
      move = { ...PoGoAPI.getDynamaxAttack(pokemon.pokemonId, quick.type, data.moves, level, quick) };
      if (page.advEffect[member] === "cannon") move.power += level === 3 ? 100 : 50;
    }
    if (!move) return null;
    const blade = page.advEffect[member] === "blade" ? Calculator.BladeBoost(mode) : 1;
    return Math.floor(
      PoGoAPI.getDamage(pokemon, page.defender, move, data.types, page.attackerStats[member][slot], bossStats, [page.weather, false, false, page.friendship[member]], bossSide, mode,
        page.shroom[member] === "true" ? 2 : 1, PoGoAPI.getDefenseMultiplier(mode) * PoGoAPI.getHelperBonusDamage(page.helperBonus) * blade),
    );
  };
  const bossAttack = (member: number, slot: number, name: string, dodged: boolean, strong: boolean): number => {
    const targeted = name === page.targetAttack.moveId;
    const bash = page.advEffect[member] === "bash" ? 1 / Calculator.BashBoost(mode) : 1;
    const strength = (targeted && !dodged ? 2 : 1) * (custom ? page.customBossAtkMult : 1) * multiplier * bash;
    return Math.floor(
      PoGoAPI.getDamage(page.defender, page.attacker[member][slot], targeted ? page.targetAttack : page.largeAttack, data.types, bossStats, page.attackerStats[member][slot], bossSide, bossSide,
        "normal", PoGoAPI.getEnrageMultiplier(mode, strong), strength, custom),
    );
  };
  const meter = (damage: number) => Calculator.getMaxEnergyGain(damage, bossHp, mode, page.defender.pokemonId, page.customEnergyGainMult);
  return { attack, bossAttack, meter };
}

// Its last row says that it has no HP left: not an attack.
const isBossRow = (row: Row) => row.attacker?.type === "COMBATANT_DEFENDER" && row.attackMove !== "REVIVE";
const isEnrage = (move = "") => move.startsWith("DYNAMAX_ENRAGE");

/** Milliseconds between two attacks of the boss with nothing between them: no Max phase, no announcement. */
function bossPace(rows: Row[], spread: string): Map<string, number[]> {
  const seen = new Map<string, number[]>();
  let last: Row | null = null;
  for (const row of rows) {
    if (row.phase || isEnrage(row.attackMove)) last = null;
    else if (isBossRow(row) && row.currentTime !== last?.currentTime) {
      const kind = (r: Row) => (r.attackMove === spread ? "spread" : "targeted");
      if (last) {
        const pair = `${kind(last)} to ${kind(row)}`;
        seen.set(pair, [...(seen.get(pair) ?? []), row.currentTime! - last.currentTime!]);
      }
      last = row;
    }
  }
  return seen;
}

/**
 * The same time on this site: the pause after the last attack, the one before the next, and its whole
 * duration. `atWindow`: the same pauses, but the damage lands at the damage window of the move.
 */
function ownPace(page: MaxPage, kind: string, atWindow = false): number {
  const [last, next] = kind.split(" to ").map((k) => (k === "targeted" ? 1 : 0));
  const move = (k: number) => (k ? page.targetAttack : page.largeAttack);
  const early = (k: number) => (atWindow ? move(k).durationMs - move(k).damageWindowStartMs : 0);
  return PoGoAPI.getDynamaxDelayAfterMove(page.raidMode)[last] + PoGoAPI.getDynamaxRaidDelays(page.raidMode)[next] + move(next).durationMs + early(last) - early(next);
}

export type MaxAverages = { wins: number; removed: number; timeMs: number; phases: number; faints: number };

export function compareMax(page: MaxPage, input: MaxInput, battles: OwnMaxBattle[], result: ServerMaxResult, data: { types: any[]; moves: any[] }): { differences: MaxDifference[]; own: MaxAverages; server: MaxAverages } {
  const found: MaxDifference[] = [];
  const differs = (step: MaxStep, what: string, a: number, b: number) => {
    const old = found.find((d) => d.step === step && d.what === what);
    if (!old) found.push({ step, what, pokechespin: a, pokebattler: b });
    else if (Math.abs(b / a - 1) > Math.abs(old.pokebattler / old.pokechespin - 1)) Object.assign(old, { pokechespin: a, pokebattler: b });
  };
  const answer = toMaxAnswer(input, result);
  const { log } = toMaxLog(input, result);
  const [mine, theirs] = [battles.map(ownHits), toHits(log)];
  const boss = ownBoss(page, data.types);

  // 1. The request.
  const combatants = result.combatants ?? [];
  const serverBoss = combatants.find((c) => c.combatantInfo?.type === "COMBATANT_DEFENDER");
  if (serverBoss?.maxHp !== boss.hp) differs("request", "HP of the boss", boss.hp, serverBoss?.maxHp ?? 0);
  page.attacker[0].forEach((p, i) => {
    const hp = Math.floor(Calculator.getEffectiveStamina(p.stats.baseStamina, page.attackerStats[0][i][3], page.attackerStats[0][i][0]));
    const other = combatants.find((c) => c.combatantInfo?.type !== "COMBATANT_DEFENDER" && (c.combatantInfo?.index ?? 0) === i)?.maxHp;
    if (other && other !== hp) differs("request", "HP of a Pokémon", hp, other);
  });

  // 2. The damage of each hit, and 3. what it does to the energy. Every hit of the server's battle is
  // calculated again with this site's formulas, so who is in the battle does not matter.
  const { attack, bossAttack, meter } = formulas(page, boss.hp, data);
  const rows = result.combatResult ?? [];
  let strong = false;
  // The meter: the server writes whole numbers, so sums of many hits are compared.
  let run = { from: 0, meter: 0, own: 0, hits: 0, orbs: 0 };
  const finishRun = () => {
    if (run.hits > 1 && Math.abs(run.meter - run.from - run.own) > 1.05) differs("energy", "Max meter, sum of the hits up to a Max phase", run.own, run.meter - run.from);
    run = { from: 0, meter: 0, own: 0, hits: 0, orbs: 0 };
  };
  const energies = new Map<string, { at: number; energy: number }>();
  const gone = page.attacker.map(() => 0);
  // The server counts nothing until the first trainer's first hit after a Max phase is over.
  let [afterPhase, lost, lostMost] = [false, 0, 0];
  let taken = 0;
  const lastHit = new Map<number, { slot: number; energy: number }>();
  for (const row of rows) {
    const who = (isBossRow(row) ? row.defender : row.attacker) ?? {};
    const [member, slot, move, damage] = [who.group ?? 0, who.index ?? 0, row.attackMove ?? "", row.damage ?? 0];
    const key = `${member}/${slot}`;
    if (move === "DYNAMAX_ENRAGE_BOOST") strong = true;
    if (move === "REVIVE" && row.attacker?.type !== "COMBATANT_DEFENDER") gone[member]++;
    if (row.phase) {
      finishRun();
      [afterPhase, lost] = [true, 0];
      // The energy of the last hit is still there in the phase.
      const last = row.attackMove === "DYNAMAX_START" ? lastHit.get(member) : undefined;
      if (last?.slot === slot && last.energy !== (row.energy ?? 0)) differs("energy", "own energy after a hit in the moment a Max phase starts", last.energy, row.energy ?? 0);
      if (row.attackMove === "DYNAMAX_START") lastHit.delete(member);
      energies.clear();
    }
    if (isBossRow(row) || move === "PARTY_SWAP") lastHit.delete(member);
    if (isBossRow(row)) {
      // A hit gives energy to the Pokémon it hits.
      energies.delete(key);
      if (isEnrage(move)) {
        if (damage) differs("damage", "announcement of the boss", 0, damage);
        continue;
      }
      const own = bossAttack(member, slot, move, Boolean(row.dodgePercent), strong);
      // With Max Guard up only a part of the damage arrives.
      if (damage && !row.shield && own !== damage) differs("damage", `boss, ${move === page.targetAttack.moveId ? "targeted" : "spread"} attack${row.dodgePercent ? ", dodged" : ""}${strong ? ", desperate" : ""}`, own, damage);
      continue;
    }
    const own = damage ? attack(member, slot, move) : null;
    if (own === null) {
      if (move !== "DYNAMAX_ORB") continue;
      if (afterPhase && !row.dynamaxEnergy) lost += PoGoAPI.GetMaxOrbEnergy();
      else run.orbs += PoGoAPI.GetMaxOrbEnergy();
      continue;
    }
    taken += damage;
    // The last hit takes only what is left of the boss.
    if (own !== damage && taken < boss.hp) differs("damage", row.phase ? "Max Attack" : move.endsWith("_FAST") ? "own fast hit" : "own charged hit", own, damage);
    if (row.phase) continue;
    const now = row.dynamaxEnergy ?? 0;
    const counts = !(afterPhase && now === 0);
    if (counts) afterPhase = false;
    else lost += meter(damage);
    lostMost = Math.max(lostMost, lost);
    if (now >= 100 || gone.some((n) => n >= 3)) run = { from: now, meter: now, own: 0, hits: 0, orbs: 0 };
    else run = { ...run, meter: now, own: run.own + run.orbs + (counts ? meter(damage) : 0), hits: run.hits + 1, orbs: 0 };
    lastHit.set(member, { slot, energy: row.energy ?? 0 });
    if (move.endsWith("_FAST")) {
      const quick = page.quickMove[member][slot];
      const before = energies.get(key);
      const energy = row.energy ?? 0;
      // A swap for defense takes the attack in progress away, with its energy: only hits in a row count.
      if (before && row.currentTime! - before.at === quick.durationMs && energy < 100 && energy - before.energy !== quick.energyDelta) {
        differs("energy", "energy after a fast attack", quick.energyDelta, energy - before.energy);
      }
      energies.set(key, { at: row.currentTime!, energy });
    } else energies.delete(key);
  }

  if (lostMost) differs("energy", "Max energy of the first hits after a Max phase (most in one battle)", lostMost, 0);

  // 4. Max phases.
  const perPhase = (hits: Hit[]) => ({
    max: hits.filter((h) => h.kind === "max").length,
    shield: hits.filter((h) => h.kind === "shield").length,
    heal: hits.filter((h) => h.kind === "heal").length,
  });
  const ownCasts = mine.map(perPhase);
  const serverCasts = perPhase(theirs);
  const share = (c: { max: number; shield: number; heal: number }, k: "shield" | "heal") => c[k] / Math.max(1, c.max + c.shield + c.heal);
  for (const kind of ["shield", "heal"] as const) {
    const own = mean(ownCasts.map((c) => share(c, kind)));
    if (Math.abs(own - share(serverCasts, kind)) > 0.05) differs("phases", `share of Max moves that are ${kind === "shield" ? "Max Guard" : "Max Spirit"}`, own, share(serverCasts, kind));
  }

  // 5. The times.
  for (const [kind, values] of bossPace(rows, page.largeAttack.moveId)) {
    const [own, atWindow] = [ownPace(page, kind), ownPace(page, kind, true)];
    const time = median(values);
    if (Math.abs(atWindow - time) > 50) differs("timing", `pause of the boss, ${kind}`, atWindow, time);
    else if (Math.abs(own - time) > 50) differs("timing", `moment of the damage, ${kind}`, own, time);
  }
  // After a Max phase, per kind of attack, without the attack's own duration.
  type Moment = { at: number; move: string; what: "phase" | "attack" | "announcement" };
  const waits = (moments: Moment[]) => {
    const seen = new Map<string, number[]>();
    let phase: number | null = null;
    for (const m of moments) {
      if (m.what === "phase") phase = m.at;
      else {
        const targeted = m.move === page.targetAttack.moveId;
        const pause = m.at - (phase ?? 0) - (targeted ? page.targetAttack : page.largeAttack).durationMs;
        const kind = targeted ? "targeted" : "spread";
        if (phase !== null && m.what === "attack") seen.set(kind, [...(seen.get(kind) ?? []), pause]);
        phase = null;
      }
    }
    return seen;
  };
  const ownWaits = joined(mine.map((hits) => waits(hits.flatMap((h): Moment[] => {
    if (["max", "shield", "heal"].includes(h.kind)) return [{ at: h.at, move: "", what: "phase" }];
    return h.kind === "boss" ? [{ at: h.at, move: h.move, what: "attack" }] : [];
  }))));
  let clock = 0;
  const serverWaits = waits(rows.flatMap((r): Moment[] => {
    if (r.phase) return [{ at: clock, move: "", what: "phase" }];
    clock = r.currentTime ?? clock;
    return isBossRow(r) ? [{ at: clock, move: r.attackMove ?? "", what: isEnrage(r.attackMove) ? "announcement" : "attack" }] : [];
  }));
  for (const [kind, times] of serverWaits) {
    const others = ownWaits.get(kind);
    // The server's phase can start 250 ms after the hit that fills the meter.
    if (others && Math.abs(median(others) - median(times)) > 300) differs("timing", `pause of the boss after a Max phase, ${kind}`, median(others), median(times));
  }
  const first = rows.find((r) => isBossRow(r) && r.damage);
  if (first && !first.phase) {
    const own = ownPace(page, `spread to ${first.attackMove === page.targetAttack.moveId ? "targeted" : "spread"}`);
    if (Math.abs(own - first.currentTime!) > 50) differs("timing", "first attack of the boss", own, first.currentTime!);
  }
  for (const kind of ["enraged", "desperate"] as const) {
    const times = mine.flatMap((h) => h.filter((x) => x.kind === kind).map((x) => x.at));
    const time = theirs.find((x) => x.kind === kind)?.at;
    if (times.length && time !== undefined && Math.abs(times[0] - time) > 50) differs("timing", kind === "enraged" ? "boss gets desperate" : "boss attacks get stronger", times[0], time);
  }

  // 6. The averages.
  const own: MaxAverages = {
    wins: mean(battles.map((x) => (x.win ? 1 : 0))),
    removed: mean(battles.map((x) => (x.win ? 1 : Math.min(1, x.attackerDamage.flat().reduce((p: number, q: number) => p + q, 0) / boss.hp)))),
    timeMs: mean(battles.map((x) => x.time)),
    phases: mean(battles.map((x) => x.dynamaxPhases)),
    faints: mean(battles.map((x) => x.attackerFaints[0].filter(Boolean).length)),
  };
  const server: MaxAverages = {
    wins: result.winRatio ?? 0,
    removed: answer.damage / boss.hp,
    timeMs: result.totalCombatTime ?? 0,
    phases: answer.maxPhases,
    faints: result.deaths ?? 0,
  };
  const error = Math.sqrt(mean(battles.map((x) => (x.time - own.timeMs) ** 2)) / battles.length);
  if (Math.abs(own.wins - server.wins) > 0.25) differs("result", "share of battles won", own.wins, server.wins);
  if (Math.abs(own.removed - server.removed) > 0.05) differs("result", "share of the boss's HP taken", own.removed, server.removed);
  if (Math.abs(own.timeMs - server.timeMs) > Math.max(0.05 * own.timeMs, 3 * error)) differs("result", "length of the battle", own.timeMs, server.timeMs);
  if (Math.abs(own.faints - server.faints) > 0.75) differs("result", "fainted Pokémon, first trainer", own.faints, server.faints);
  return { differences: found, own, server };
}
