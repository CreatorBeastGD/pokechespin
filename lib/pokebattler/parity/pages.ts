/**
 * The raid page without a browser: reads an address of this site the way app/page.tsx does, and
 * plays it on this site's own calculation with fixed random numbers.
 */
import { Calculator } from "../../calculations";
import { PoGoAPI } from "../../PoGoAPI";
import type { RaidPage } from "../page";

export type GameData = { pokemon: any[]; moves: any[]; types: any[] };
export type Page = RaidPage & { bonusDefender: any[]; energyResolveBug: boolean };

/** What the settings menu stores on a first visit. */
const FIRST_VISIT: Record<string, string> = {
  doubleFriendshipBonus: "true",
  customBladeBoostAmount: "0.1",
  customBladeBoostAffectsMoves: "false",
  selfMegaBoost: "false",
  gemless: "false",
};

export function firstVisit(): void {
  const values = new Map(Object.entries(FIRST_VISIT));
  (globalThis as any).localStorage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, String(value)),
    removeItem: (key: string) => void values.delete(key),
  };
}

export function pageFromAddress(address: string, data: GameData): Page {
  const params = new URL(address).searchParams;
  const slots = Array.from({ length: parseInt(params.get("num_pokemon") ?? "1") }, (_, i) => i + 1);
  const pokemon = (id: string | null) => {
    const found = id && PoGoAPI.getPokemonPBByID(id, data.pokemon)[0];
    if (!found) throw new Error(`Unknown Pokémon ${id}`);
    return found;
  };
  const move = (id: string | null) => {
    const found = id && PoGoAPI.getMovePBByID(id, data.moves);
    if (!found) throw new Error(`Unknown move ${id}`);
    return { ...found };
  };
  // A charged move keeps the name of the address: "+" moves carry the Mega level in it.
  const charged = (id: string | null) => ({ ...move(id), moveId: id as string });
  const stats = (text: string | null) => (text ?? "50,15,15,15").split(",").map(parseFloat);
  const weather = params.get("weather") ?? "EXTREME";
  return {
    attacker: slots.map((i) => pokemon(params.get(`attacker${i}`))),
    quickMove: slots.map((i) => move(params.get(`attacker_fast_attack${i}`))),
    chargedMove: slots.map((i) => charged(params.get(`attacker_cinematic_attack${i}`))),
    secondChargedMove: slots.map((i) => {
      const id = params.get(`attacker_cinematic_attack${i}_2`);
      return id ? charged(id) : null;
    }),
    attackerStats: slots.map((i) => stats(params.get(`attacker_stats${i}`))),
    // Shadow and Mega come from each Pokémon, weather and friendship from the page.
    bonusAttacker: slots.map((i) => {
      const [, shadow, mega] = (params.get(`attacker_bonuses${i}`) ?? "EXTREME,false,false,0").split(",");
      return [weather, shadow === "true", mega === "true", Number(params.get("friendship") ?? 0)];
    }),
    defender: pokemon(params.get("defender")),
    quickMoveDefender: move(params.get("defender_fast_attack")),
    chargedMoveDefender: move(params.get("defender_cinematic_attack")),
    defenderStats: stats(params.get("defender_stats")),
    // As the Simulate button makes it: the boss has the weather of the page, and no friends.
    bonusDefender: [weather, false, false, 0],
    raidMode: params.get("raid_mode") ?? "normal",
    boost: params.get("adv_effect") ?? "none",
    relobbyTime: parseInt(params.get("relobby_time") ?? "8"),
    peopleCount: parseInt(params.get("teams_number") ?? "1"),
    partyPower: params.get("party_power") === "true",
    avoidCharged: params.get("can_dodge") === "true",
    energyResolveBug: params.get("energy_resolve_bug") === "true",
  };
}

/** mulberry32: small, good enough here, and the same numbers everywhere. */
function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type OwnBattle = Awaited<ReturnType<typeof PoGoAPI.advancedSimulationMultiTeam>>;

/** `PoGoAPI.advancedSimulationMultiTeam` as the Simulate button calls it, once per seed. */
export async function ownBattles(page: Page, types: any[], runs: number, engine: Pick<typeof PoGoAPI, "advancedSimulationMultiTeam"> = PoGoAPI): Promise<OwnBattle[]> {
  const { random } = Math;
  const { log } = console;
  console.log = () => {};
  try {
    const battles: OwnBattle[] = [];
    for (let seed = 1; seed <= runs; seed++) {
      Math.random = seeded(seed);
      battles.push(
        await engine.advancedSimulationMultiTeam(
          page.attacker, page.defender, page.quickMove, page.chargedMove, page.quickMoveDefender, page.chargedMoveDefender,
          page.attackerStats, page.defenderStats, page.raidMode, page.bonusAttacker, page.bonusDefender, page.attacker.length, types,
          page.avoidCharged, page.relobbyTime, page.raidMode.endsWith("shadow"), page.peopleCount, page.partyPower, page.boost, page.energyResolveBug,
        ),
      );
    }
    return battles;
  } finally {
    Math.random = random;
    console.log = log;
  }
}

export const ownBossHp = (page: Page) => PoGoAPI.getRaidHealth(page.raidMode);
export const ownPokemonHp = (page: Page) =>
  page.attacker.map((p: any, i) =>
    Math.floor(Calculator.getEffectiveStamina(p.stats.baseStamina, Number(page.attackerStats[i][3]), Number(page.attackerStats[i][0]))),
  );
