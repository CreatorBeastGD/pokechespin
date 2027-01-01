/** From the state of the Dynamax page to `MaxInput`, and from its own simulation to the same numbers. */
import { Calculator } from "../calculations";
import { PoGoAPI } from "../PoGoAPI";
import { MAX_TIERS, projected, type MaxInput, type MaxStrategy, type MaxSummary, type MaxTrainer } from "./max";
import { UnsupportedError } from "./mapping";
import { checkEditedMoves, settingNotes, teamFromPage } from "./page";
import type { AdventureEffect } from "./types";

/** The arguments of `PoGoAPI.AdvancedSimulationDynamax`: one entry per trainer, then one per place. */
export type MaxPage = {
  attacker: any[][];
  defender: any;
  quickMove: any[][];
  chargedMove: any[][];
  secondChargedMove?: any[][];
  attackerStats: any[][][];
  largeAttack: any;
  targetAttack: any;
  raidMode: string;
  /** `[Max Attack, Max Guard, Max Spirit]` */
  maxMoves: number[][][];
  strategy: string[];
  shroom: string[];
  weather: string;
  helperBonus: number;
  friendship: number[];
  prioritiseEnergy: boolean;
  advEffect: string[];
  customBossHP: number;
  customBossCPM: number;
  customBossAtkMult: number;
  customEnergyGainMult: number;
};

const isCustom = (mode: string) => mode === "raid-custom-dmax" || mode === "raid-custom-gmax";

/** The boss as this page plays it. */
export function ownBoss(page: Pick<MaxPage, "defender" | "raidMode" | "customBossHP" | "customBossCPM">, types: any[]): { hp: number; cpMultiplier: number } {
  if (isCustom(page.raidMode)) return { hp: page.customBossHP, cpMultiplier: page.customBossCPM };
  const { type, type2, pokemonId } = page.defender;
  return {
    hp: Calculator.getEffectiveDMAXHP(page.raidMode, pokemonId, PoGoAPI.hasDoubleWeaknesses(type, type2, types)),
    cpMultiplier: Calculator.getCPM(PoGoAPI.convertStats([40, 15, 15, 15], page.raidMode, pokemonId)[0]),
  };
}

/**
 * Who does what in a Max phase, chosen with this site's own damage functions and by the rules of
 * `AdvancedSimulationDynamax` (dmgScore, tankScore). The healer is the one whose Max Spirit gives
 * the most. The server needs a separate attacker, so when one Pokémon would do both, the attacker is
 * the best of the others.
 */
export function choosePlaces(page: MaxPage, trainer: number, data: { types: any[]; moves: any[] }): MaxTrainer["places"] {
  const none = [page.weather, false, false, 0];
  const friends = [page.weather, false, false, page.friendship[trainer]];
  const custom = isCustom(page.raidMode);
  const boss = PoGoAPI.convertStats([40, 15, 15, 15], page.raidMode, page.defender.pokemonId).slice();
  if (custom) boss[0] = page.customBossCPM;
  const strength = custom ? page.customBossAtkMult : PoGoAPI.getDamageMultiplier(page.raidMode, page.defender.pokemonId);
  const scores = page.attacker[trainer].map((pokemon, i) => {
    const stats = page.attackerStats[trainer][i].map(Number);
    const [attack, guard, spirit] = page.maxMoves[trainer][i].map(Number);
    const fast = page.quickMove[trainer][i];
    const hp = Calculator.getEffectiveStamina(pokemon.stats.baseStamina, stats[3], stats[0]);
    const zamazenta = pokemon.pokemonId === "ZAMAZENTA_CROWNED_SHIELD_FORM";
    const left = (move: any) =>
      (hp - Math.max(0, PoGoAPI.getDamage(page.defender, pokemon, move, data.types, boss, stats, none, friends, "normal", 0, strength, custom) - (zamazenta ? guard * 20 : 0))) / hp;
    const maxAttack = PoGoAPI.getDynamaxAttack(pokemon.pokemonId, fast.type, data.moves, attack, fast);
    if (!maxAttack) throw new UnsupportedError("A Pokémon of this battle has no Max Attack.");
    return {
      damage: PoGoAPI.getDamage(pokemon, page.defender, maxAttack, data.types, stats, boss, friends, none, page.raidMode),
      guard: ((left(page.largeAttack) + left(page.targetAttack)) / 2) * (1 + (guard * (zamazenta ? 80 : 60)) / 60),
      heal: [0, 0.08, 0.12, 0.16][spirit] * hp,
    };
  });
  const best = (score: (s: (typeof scores)[number]) => number, not = -1) =>
    scores.reduce((found, s, i) => (i !== not && (found < 0 || score(s) > score(scores[found])) ? i : found), -1);
  const [guard, healer] = [best((s) => s.guard), best((s) => s.heal)];
  const busy = page.strategy[trainer] === "tank" ? guard : page.strategy[trainer] === "heal" ? healer : -1;
  return { attacker: best((s) => s.damage, busy), guard, healer };
}

export function maxFromPage(page: MaxPage, data: { types: any[]; moves: any[] }): MaxInput {
  if (!MAX_TIERS[page.raidMode]) throw new UnsupportedError("The Pokebattler server does not have this kind of Max battle.");
  const trainers = page.attacker.map((pokemon, i): MaxTrainer => {
    const team = teamFromPage({
      pokemon,
      fastMoves: page.quickMove[i],
      chargedMoves: page.chargedMove[i],
      secondChargedMoves: page.secondChargedMove?.[i],
      stats: page.attackerStats[i],
    });
    return {
      pokemon: team.map((p, j) => {
        const [attack, guard, spirit] = page.maxMoves[i][j].map(Number);
        return { ...p, max: { attack, guard, spirit } };
      }),
      strategy: page.strategy[i] as MaxStrategy,
      places: choosePlaces(page, i, data),
      friendship: Number(page.friendship[i]) || 0,
      mushroom: page.shroom[i] === "true",
      adventureEffect: (page.advEffect[i] ?? "none") as AdventureEffect,
    };
  });
  checkEditedMoves([
    ...trainers.flatMap((t) => t.pokemon.flatMap((p) => [p.fastMove, p.chargedMove, p.secondChargedMove ?? ""])),
    page.largeAttack.moveId,
    page.targetAttack.moveId,
  ]);
  return {
    trainers,
    boss: {
      pokemonId: page.defender.pokemonId,
      spreadMove: page.largeAttack.moveId,
      targetMove: page.targetAttack.moveId,
      ...ownBoss(page, data.types),
      ...(isCustom(page.raidMode) ? { custom: { attackMultiplier: page.customBossAtkMult, energyMultiplier: page.customEnergyGainMult } } : {}),
    },
    raidMode: page.raidMode,
    weather: page.weather,
    helpers: page.helperBonus,
    prioritiseEnergy: page.prioritiseEnergy,
  };
}

/** Settings of this site that only its own calculation has. */
export function maxSettingNotes(page: Pick<MaxPage, "attacker" | "friendship" | "advEffect">): string[] {
  const count = page.attacker.length;
  const effect = page.advEffect.slice(0, count).find((e) => e === "blade" || e === "bash") ?? "none";
  return settingNotes({ friendship: Math.max(...page.friendship.slice(0, count)), pokemonIds: [], trainers: count, adventureEffect: effect });
}

/** The result of `PoGoAPI.AdvancedSimulationDynamax`, a single battle, as comparable numbers. */
export function ownMaxSummary(
  result: { time: number; win: boolean; dynamaxPhases: number; attackerDamage: number[][]; attackerFaints: boolean[][] },
  bossHp: number,
  raidMode: string,
): MaxSummary {
  const dealt = result.attackerDamage.flat().reduce((a, b) => a + b, 0);
  const share = result.win ? 1 : Math.min(1, dealt / bossHp);
  const timeToWinMs = projected(result.time, share);
  return {
    engine: "pokechespin",
    battles: 1,
    winRatio: result.win ? 1 : 0,
    timeToWinMs,
    timeLimitMs: raidMode === "raid-t5-dmax" ? 400_000 : raidMode.endsWith("gmax") ? 600_000 : 480_000,
    bossHp,
    damage: bossHp * share,
    dpsPerTrainer: timeToWinMs ? bossHp / (timeToWinMs / 1000) / result.attackerDamage.length : 0,
    deaths: result.attackerFaints[0].filter(Boolean).length,
    relobbies: 0,
    maxPhases: result.dynamaxPhases,
  };
}
