"use client";

/**
 * The same lobby in the Pokebattler simulator, beside the battle that was played. Everything about it is in
 * this file. The address is public and needs no account: POST /fights of fight.pokebattler.com.
 */
import { useEffect, useState } from "react";
import { Calculator } from "../../../lib/calculations";
import { createBattle, type BattleValues, type MemberValues } from "../../../lib/multiplayer/engine";
import type { BattleSetup, Seat } from "../../../lib/multiplayer/types";
import { PoGoAPI } from "../../../lib/PoGoAPI";
import { BattleTable, type Numbers } from "./battle-table";
import type { GameData } from "./data";
import { BOX, clock } from "./styles";

const SERVER = process.env.NEXT_PUBLIC_POKEBATTLER_API || "https://fight.pokebattler.com/";
const TIMEOUT_MS = 30_000;
const BUSY = [429, 502, 503, 504];
const LONGEST_WAIT_S = 20;

/** Mode of this site to the tier and the boss of the server. */
const tierOf = (raidMode: string) => /^raid-t([1-6])-/.exec(raidMode)?.[1] ?? null;

const WEATHER: Record<string, string> = {
  EXTREME: "NO_WEATHER", SUNNY: "CLEAR", RAINY: "RAINY", FOG: "FOG", PARTLY_CLOUDY: "PARTLY_CLOUDY", CLOUDY: "OVERCAST", WINDY: "WINDY", SNOW: "SNOW",
};
const EFFECTS: Record<string, string> = { blade: "BEHEMOTH_BLADE", bash: "BEHEMOTH_BASH", cannon: "DYNAMAX_CANNON" };
const NO_CANNON = /^(ZACIAN|ZAMAZENTA)(_|$)/;

const serverMove = (id: string) => (id.endsWith("_PLUS_1") ? id.slice(0, -2) : id);

/** Who attacks, guards and heals in the Max phases. The server plays the roles it is given. */
function rolesOf(seat: Seat, team: MemberValues[]) {
  const best = (score: (m: MemberValues) => number, not = -1) =>
    team.reduce((found, m, i) => (i !== not && (found < 0 || score(m) > score(team[found])) ? i : found), -1);
  const roles = team.map(() => "ROLE_ANY");
  const strategies = team.map(() => "POWER_ONLY");
  let busy = -1;
  if (seat.role === "tank") {
    busy = best((m) => (m.guard ? 1 : 0.5) * (m.maxHp / (m.fromBoss.everybody[0] + m.fromBoss.single[0] + 1)));
    roles[busy] = "ROLE_TANK";
    strategies[busy] = "SHIELD_UNTIL_CAPPED";
  } else if (seat.role === "heal") {
    busy = best((m) => m.spirit);
    roles[busy] = "ROLE_HEALER";
    strategies[busy] = "HEAL_ONLY";
  }
  roles[best((m) => m.maxAttack.damage, busy)] = "ROLE_DPS";
  return { roles, strategies };
}

function toTrainer(seat: Seat, team: MemberValues[]) {
  const { roles, strategies } = rolesOf(seat, team);
  const effect = EFFECTS[seat.adventureEffect ?? ""];
  return {
    attackers: seat.team.map((m) => {
      const more = seat.adventureEffect === "cannon" && !NO_CANNON.test(m.pokemonId) ? 1 : 0;
      const [attack, guard, spirit] = (m.maxMoves ?? [1, 0, 0]).map((level) => level + more);
      return {
        pokemonId: m.pokemonId,
        level: String(m.stats[0]),
        cpMultiplier: Calculator.getCPM(m.stats[0]),
        individualAttack: m.stats[1],
        individualDefense: m.stats[2],
        individualStamina: m.stats[3],
        move1: serverMove(m.fastMove),
        move2: serverMove(m.chargedMove),
        ...(m.secondChargedMove ? { move3: serverMove(m.secondChargedMove) } : {}),
        friendLevel: `FRIENDSHIP_LEVEL_${seat.friendship}`,
        dynamax: true,
        maxPowerLevel: attack,
        maxShieldLevel: guard,
        maxHealLevel: spirit,
      };
    }),
    strategy: "CINEMATIC_ATTACK_WHEN_POSSIBLE",
    dodgeStrategy: "DODGE_100",
    maxStrategy: "POWER_ONLY",
    attackerMaxRoles: roles,
    attackerMaxStrategies: strategies,
    ...(effect ? { adventureEffects: [effect] } : {}),
    ...(seat.mushroom ? { maxMushroom: true } : {}),
  };
}

/** The question for this lobby, or `null` when the simulator does not have such a battle. */
export function toFight(setup: BattleSetup, values: BattleValues): Record<string, unknown> | null {
  const tier = tierOf(setup.raidMode);
  if (!tier || setup.helpers) return null;
  const [first, ...others] = setup.seats.map((seat, i) => toTrainer(seat, values.team[i]));
  const cpMultiplier = Calculator.getCPM(PoGoAPI.convertStats([40, 15, 15, 15], setup.raidMode, setup.boss.pokemonId)[0]);
  const strategy = `DYNAMAX_TIER${tier}_DEFENSE_RANDOM_MC`;
  return {
    ...first,
    ...(others.length ? { assistants: others } : {}),
    defenders: [{
      pokemonId: setup.boss.pokemonId,
      boss: `RAID_LEVEL_${tier}_MAX`,
      cpMultiplier,
      individualAttack: 15,
      individualDefense: 15,
      individualStamina: 15,
      move1: serverMove(setup.boss.fastMove),
      move2: serverMove(setup.boss.chargedMove),
    }],
    // The boss has the HP and the strength of this site.
    resolvedBossStats: { hasStats: true, hp: values.bossHp, cpm: cpMultiplier },
    defenseStrategy: strategy,
    monteCarlo: strategy,
    aggregation: "AVERAGE",
    seed: "1",
    includeDetails: true,
    weatherCondition: WEATHER[setup.weather] ?? "NO_WEATHER",
    partySwapStrategy: "SWAP_ROLE_BASED",
    reportBossHealthRemoved: true,
  };
}

type Who = { type?: string; index?: number; group?: number };
type Row = { attacker?: Who; defender?: Who; damage?: number; attackMove?: string; currentTime?: number; dodgePercent?: number; phase?: number };
export type FightAnswer = { winRatio?: number; numSims?: number; combatants?: { combatantInfo?: Who; endHp?: number }[]; combatResult?: Row[] };

export type Simulated = { battles: number; winRatio: number; won: boolean; timeMs: number; phases: number; rows: Numbers[] };

const isBoss = (who?: Who) => who?.type === "COMBATANT_DEFENDER";

/** The typical battle of the answer, a row for every trainer. Zero and false are left out by the server. */
export function fromAnswer(answer: FightAnswer, trainers: number, bossHp: number): Simulated {
  const rows = Array.from({ length: trainers }, () => ({ damage: 0, dodges: 0, faints: 0 }));
  let [timeMs, phases, inPhase] = [0, 0, false];
  for (const row of answer.combatResult ?? []) {
    if (row.phase && !inPhase) phases++;
    inPhase = Boolean(row.phase);
    // The clock stands still in a Max phase.
    if (!inPhase) timeMs = row.currentTime ?? timeMs;
    const trainer = rows[(isBoss(row.attacker) ? row.defender : row.attacker)?.group ?? 0];
    if (!trainer) continue;
    if (isBoss(row.attacker)) trainer.dodges += row.dodgePercent ? 1 : 0;
    else trainer.damage += row.damage ?? 0;
  }
  for (const { combatantInfo, endHp } of answer.combatants ?? []) {
    const trainer = rows[combatantInfo?.group ?? 0];
    if (trainer && !isBoss(combatantInfo) && (endHp ?? 0) <= 0) trainer.faints++;
  }
  return { battles: answer.numSims ?? 1, winRatio: answer.winRatio ?? 0, won: rows.reduce((sum, r) => sum + r.damage, 0) >= bossHp, timeMs, phases, rows };
}

const pause = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(timer), reject(signal.reason)), { once: true });
  });

/** Asks once, and once more when the server is busy. */
async function simulate(fight: Record<string, unknown>, signal: AbortSignal): Promise<FightAnswer> {
  const ask = () =>
    fetch(new URL("fights", SERVER), {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(fight),
      credentials: "omit",
      signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
    });
  let response = await ask();
  if (BUSY.includes(response.status)) {
    const seconds = Number(response.headers.get("Retry-After")) || 3;
    await pause(Math.min(seconds, LONGEST_WAIT_S) * 1000, signal);
    response = await ask();
  }
  if (!response.ok) throw new Error(`The simulator answered ${response.status}.`);
  return response.json();
}

const TITLE = "The simulator's battle";

export function SimulatorBattle({ setup, names, data }: { setup: BattleSetup; names: string[]; data: GameData }) {
  const [answer, setAnswer] = useState<Simulated | "none" | "failed" | null>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    const stop = new AbortController();
    setAnswer(null);
    const { values } = createBattle(setup, data);
    const fight = toFight(setup, values);
    if (!fight) return setAnswer("none");
    simulate(fight, stop.signal).then(
      (result) => !stop.signal.aborted && setAnswer(fromAnswer(result, setup.seats.length, values.bossHp)),
      () => !stop.signal.aborted && setAnswer("failed"),
    );
    return () => stop.abort();
    // The lobby stays the same while this is shown.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tries]);

  if (answer === "none") return null;
  if (!answer || answer === "failed") {
    return (
      <section className={BOX} aria-label={TITLE}>
        <h2 className="font-semibold">{TITLE}</h2>
        {answer ? (
          <p className="mt-2 text-sm">The Pokebattler simulator did not answer. <button type="button" className="link" onClick={() => setTries(tries + 1)}>Try again</button></p>
        ) : <p className="mt-2 text-sm text-muted-foreground" role="status">The Pokebattler simulator plays the same lobby...</p>}
      </section>
    );
  }
  return (
    <BattleTable title={TITLE} names={names.map((name, i) => name || `Trainer ${i + 1}`)} rows={answer.rows}>
      {answer.won ? "Won" : "Lost"} after {clock(answer.timeMs)}, {answer.phases} Max {answer.phases === 1 ? "phase" : "phases"}. The same teams in the Pokebattler simulator, which wins {Math.round(answer.winRatio * 100)}% of {answer.battles} battles.
    </BattleTable>
  );
}
