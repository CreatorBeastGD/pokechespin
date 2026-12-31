/** The Dynamax page without a browser: reads its addresses and plays them on this site's own simulation. */
import { PoGoAPI } from "../../PoGoAPI";
import type { MaxPage } from "../max-page";
import type { GameData } from "./pages";

export function maxPageFromAddress(address: string, data: GameData): MaxPage {
  const params = new URL(address).searchParams;
  const get = (name: string) => params.get(name) ?? "";
  const members = Array.from({ length: Number(get("num_members") || 1) }, (_, i) => i + 1);
  const each = <T>(read: (place: string) => T) => members.map((i) => [1, 2, 3].map((j) => read(`${i}${j}`)));
  const found = <T>(what: string, value: T | null | undefined): T => {
    if (!value) throw new Error(`Unknown: ${what}`);
    return value;
  };
  const pokemon = (id: string) => found(id, PoGoAPI.getPokemonPBByID(id, data.pokemon)[0]);
  // The site answers an unknown move with an empty one.
  const move = (id: string) => {
    const value = PoGoAPI.getMovePBByID(id, data.moves);
    return found(id, value?.moveId ? value : null);
  };
  const numbers = (text: string) => text.split(",").map(parseFloat);
  return {
    attacker: each((p) => pokemon(get(`attacker${p}`))),
    quickMove: each((p) => move(get(`attacker_fast_attack${p}`))),
    chargedMove: each((p) => move(get(`attacker_cinematic_attack${p}`))),
    secondChargedMove: each((p) => (get(`attacker_cinematic_attack${p}_2`) ? move(get(`attacker_cinematic_attack${p}_2`)) : null)),
    attackerStats: each((p) => numbers(get(`attacker_stats${p}`))),
    maxMoves: each((p) => numbers(get(`attacker_max_moves${p}`))),
    defender: pokemon(get("defender")),
    largeAttack: move(get("defender_fast_attack")),
    targetAttack: move(get("defender_cinematic_attack")),
    raidMode: get("raid_mode"),
    weather: get("weather"),
    strategy: get("strategy").split(","),
    shroom: get("shroom").split(","),
    advEffect: get("adv_effect").split(","),
    friendship: numbers(get("friendship")),
    helperBonus: Number(get("helper_bonus")),
    prioritiseEnergy: get("prioritise_energy") === "true",
    customBossHP: Number(get("custom_hp") || 10000),
    customBossCPM: Number(get("custom_cpm") || 1),
    customBossAtkMult: Number(get("custom_atk_mult") || 1),
    customEnergyGainMult: Number(get("custom_energy_gain_mult") || 1),
  };
}

export type OwnMaxBattle = Awaited<ReturnType<typeof PoGoAPI.AdvancedSimulationDynamax>>;

/** mulberry32, as in pages.ts */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `PoGoAPI.AdvancedSimulationDynamax` as the Simulate button calls it, once per seed, without the network. */
export async function ownMaxBattles(page: MaxPage, data: GameData, runs: number): Promise<OwnMaxBattle[]> {
  const { random } = Math;
  const { log } = console;
  const { getTypes, getAllMovesPB } = PoGoAPI;
  PoGoAPI.getTypes = async () => data.types;
  PoGoAPI.getAllMovesPB = async () => data.moves;
  console.log = () => {};
  try {
    const battles: OwnMaxBattle[] = [];
    for (let seed = 1; seed <= runs; seed++) {
      Math.random = seeded(seed);
      battles.push(
        await PoGoAPI.AdvancedSimulationDynamax(
          page.attacker, page.defender, page.quickMove, page.chargedMove, page.attackerStats, page.largeAttack, page.targetAttack, page.raidMode,
          structuredClone(page.maxMoves), page.strategy, page.shroom, page.weather, page.helperBonus, page.friendship, page.prioritiseEnergy, page.advEffect,
          page.customBossHP, page.customBossCPM, page.customBossAtkMult, page.customEnergyGainMult, page.secondChargedMove,
        ),
      );
    }
    return battles;
  } finally {
    Math.random = random;
    console.log = log;
    Object.assign(PoGoAPI, { getTypes, getAllMovesPB });
  }
}
