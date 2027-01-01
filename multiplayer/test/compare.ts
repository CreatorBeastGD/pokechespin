/**
 * Plays the same lobbies with PoGoAPI.AdvancedSimulationDynamax and with bots on the battle engine.
 *   npx tsx multiplayer/test/compare.ts [battles]
 */
import { ownRule } from "../../lib/multiplayer/bots";
import { createBattle, isOver, step } from "../../lib/multiplayer/engine";
import type { BattleSetup } from "../../lib/multiplayer/types";
import { PoGoAPI } from "../../lib/PoGoAPI";
import { data, LOBBIES } from "./battles";

const RUNS = Number(process.argv[2] ?? 100);
type Result = { won: number; seconds: number; phases: number; taken: number; faints: number };
const mean = (results: Result[]): Result => {
  const sum = (key: keyof Result) => results.reduce((a, r) => a + r[key], 0) / results.length;
  return { won: 100 * sum("won"), seconds: sum("seconds"), phases: sum("phases"), taken: sum("taken"), faints: sum("faints") };
};

export function withEngine(setup: BattleSetup, seed: number): Result {
  let battle = createBattle({ ...setup, seed }, data);
  let taken = 0;
  while (!isOver(battle.state)) {
    const actions = setup.seats.flatMap((_, seat) => ownRule(battle, seat) ?? []);
    const next = step(battle, actions);
    battle = next.battle;
    for (const e of next.events) {
      if (e.kind === "hit" && e.to !== "boss") taken += e.damage;
      // "phase": somebody else has just filled the Max meter.
      if (e.kind === "rejected" && e.why !== "phase") throw new Error(`The rule did something impossible: ${e.why}`);
    }
  }
  const { state } = battle;
  return { won: state.stage === "won" ? 1 : 0, seconds: state.t / 1000, phases: state.maxPhase, taken, faints: state.seats.reduce((a, s) => a + s.faints, 0) };
}

async function withSimulation(setup: BattleSetup): Promise<Result> {
  const each = <T>(read: (member: BattleSetup["seats"][0]["team"][0]) => T) => setup.seats.map((s) => s.team.map(read));
  const move = (id: string) => PoGoAPI.getMovePBByID(id, data.moves, true);
  const four = <T>(read: (s: BattleSetup["seats"][0]) => T) => setup.seats.map(read);
  const r = await PoGoAPI.AdvancedSimulationDynamax(
    each((m) => PoGoAPI.getPokemonPBByID(m.pokemonId, data.pokemon, true)[0]), PoGoAPI.getPokemonPBByID(setup.boss.pokemonId, data.pokemon, true)[0],
    each((m) => move(m.fastMove)), each((m) => move(m.chargedMove)), each((m) => m.stats), move(setup.boss.fastMove), move(setup.boss.chargedMove), setup.raidMode,
    each((m) => [...(m.maxMoves ?? [1, 0, 0])]), four((s) => ({ attack: "dmg", tank: "tank", heal: "heal" })[s.role ?? "attack"]), four((s) => String(!!s.mushroom)),
    setup.weather, setup.helpers, four((s) => s.friendship), false, four((s) => s.adventureEffect ?? "none"), 1, 1, 1, 1,
    each((m) => (m.secondChargedMove ? move(m.secondChargedMove) : null)),
  );
  return {
    won: r.win ? 1 : 0, seconds: r.time / 1000, phases: r.dynamaxPhases, faints: r.attackerFaints.flat().filter(Boolean).length,
    taken: r.battleLog.reduce((a: number, e: any) => a + (e.attacker === "defender" ? e.damage ?? 0 : 0), 0),
  };
}

async function main() {
  Object.defineProperty(globalThis, "localStorage", { configurable: true, writable: true, value: { getItem: () => null } });
  PoGoAPI.getTypes = async () => data.types;
  PoGoAPI.getAllMovesPB = async () => data.moves;
  const print = console.log;
  for (const [name, setup] of Object.entries(LOBBIES)) {
    console.log = () => {};
    const simulation: Result[] = [];
    for (let i = 0; i < RUNS; i++) simulation.push(await withSimulation(setup));
    console.log = print;
    const engine = Array.from({ length: RUNS }, (_, i) => withEngine(setup, i + 1));
    print(`\n${name}`);
    const [a, b] = [mean(simulation), mean(engine)];
    for (const key of Object.keys(a) as (keyof Result)[]) {
      const difference = a[key] ? `${(100 * (b[key] / a[key] - 1)).toFixed(0)} %` : "";
      print(`  ${key.padEnd(8)} simulation ${a[key].toFixed(1).padStart(8)}   engine ${b[key].toFixed(1).padStart(8)}   ${difference}`);
    }
  }
}
if (process.argv[1]?.endsWith("compare.ts")) void main();
