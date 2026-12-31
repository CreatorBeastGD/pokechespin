/**
 * Why the two calculations differ, one rule at a time.
 *
 * Each rule changes ONE thing of this site's calculation to what the Pokebattler server does: a line of
 * a copy of lib/PoGoAPI.ts, a setting or an input. When a difference goes away with a rule, that rule is
 * its cause. Only for the comparison: no page uses these copies, and lib/PoGoAPI.ts is never changed.
 */
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { PoGoAPI } from "../../PoGoAPI";
import { isMega } from "../mapping";
import type { OwnBattle, Page } from "./pages";

export type Engine = Pick<typeof PoGoAPI, "advancedSimulationMultiTeam">;

type Rule = {
  /** What the server does instead. */
  says: string;
  /** Text of `advancedSimulationMultiTeam` and what stands there instead. */
  code?: [string, string][];
  /** Settings of the page (localStorage). */
  settings?: Record<string, string>;
  page?: (page: Page) => Page;
  /** Raids where the rule cannot change anything are left out, to save time. */
  for?: (page: Page) => boolean;
};

const shadow = (page: Page) => page.raidMode.endsWith("shadow");
const superMega = (page: Page) => page.raidMode === "raid-t7-supermega";
const enraging = (page: Page) => superMega(page) || shadow(page);

/** Damage window of the "+" moves in the server's list of moves, where it is not 2 ms before the end. */
const PLUS_WINDOW: Record<string, number> = { DYNAMIC_PUNCH_PLUS: 1000 };

export const RULES = {
  "boss-pause": {
    says: "The boss waits 1.5 or 2.0 s after an attack, never 2.5 s.",
    code: [["(Math.floor(Math.random() * 3) * -500) - 1501", "(Math.floor(Math.random() * 2) * -500) - 1501"]],
  },
  "boss-charged": {
    says: "With enough energy the boss chooses the charged attack in 30 % of the cases, not 50 %, chooses before the pause, and then waits only 0.5 s.",
    code: [
      ["if (Math.random() > 0.5) {", "if (nextCharged) {"],
      ["                defenderMove = null;\n\n            }", `                defenderMove = null;
                nextCharged = defenderEnergy >= -chargedMoveDefender.energyDelta && Math.random() < 0.3;
                if (nextCharged) defenderDamageStart = -501;
            }`],
    ],
  },
  "coming-in": {
    says: "A Pokémon that is not in yet cannot be hit.",
    code: [
      ["                attackerFaint[currentAttackerIndex] = false;\n                // Defender has casted", "                attackerFaint[currentAttackerIndex] = false;\n                entering = false;\n                // Defender has casted"],
      ["(attackerFaint[currentAttackerIndex]) ? 0 :", "(attackerFaint[currentAttackerIndex] || (entering && attackerDamageStart < -1)) ? 0 :"],
      ["                    attackerMove = null;\n                    // Attacker has a 1.5", "                    attackerMove = null;\n                    entering = true;\n                    // Attacker has a 1.5"],
    ],
  },
  "same-moment": {
    says: "A Pokémon's own hit that lands in the same moment as the hit that knocks it out still counts.",
    // A few milliseconds earlier, so that it comes before the boss's hit of the same half second.
    code: [["time === attackerDamageStart + attackerMove.damageWindowStartMs)", "time === attackerDamageStart + Math.max(1, attackerMove.damageWindowStartMs - 10))"]],
  },
  "timer": {
    says: "The battle ends at the raid timer or when the team has fainted three times; time and fainted Pokémon are then scaled up to the full HP of the boss.",
    code: [["while (attackerDamage <= defenderHealth) {", `while (attackerDamage <= defenderHealth) {
            if (time > this.getRaidTime(raidMode) * 1000 || neededRelobbies >= 3) {
                return serverEstimate({time, battleLog, attackerFaints, attackerDamage, neededRelobbies}, Calculator.getEffectiveStaminaForRaid(0, 15, 40, raidMode), defenderDamage[currentAttackerIndex] / attackerHealth[currentAttackerIndex], raidMode);
            }`]],
  },
  "enraged-hp": {
    says: "An enraged Shadow boss has no more HP than before.",
    code: [["defenderHealth = defenderHealth * 1.2;", ""]],
    for: shadow,
  },
  "enraged-stats": {
    says: "Enraged Shadow boss: attack (1.81 x base + IV), defense (3 x base + IV). Theirs: 1.8 x and 3.2 x (base + IV).",
    code: [
      ["this.getDamageEnraged(attacker[currentAttackerIndex], defender, attackerMove, types, attackerStats[currentAttackerIndex], defenderStats, bonusAttacker[currentAttackerIndex], bonusDefender, raidMode, false,", "this.getDamage(attacker[currentAttackerIndex], stronger(defender, 1, 3), attackerMove, types, attackerStats[currentAttackerIndex], defenderStats, bonusAttacker[currentAttackerIndex], bonusDefender, raidMode, 0,"],
      ["this.getDamageEnraged(defender, attacker[currentAttackerIndex], defenderMove, types, defenderStats, attackerStats[currentAttackerIndex], bonusDefender, bonusAttacker[currentAttackerIndex], \"normal\", true,", "this.getDamage(stronger(defender, isEnraged ? 1.81 : 1.8, 1), attacker[currentAttackerIndex], defenderMove, types, defenderStats, attackerStats[currentAttackerIndex], bonusDefender, bonusAttacker[currentAttackerIndex], \"normal\", 1,"],
    ],
    for: enraging,
  },
  "enraged-super-mega": {
    says: "Enraged Super Mega boss: defense (4 x base + IV). Theirs: a quarter of the damage.",
    code: [["isSuperMegaEnraged ? this.getDamage(attacker[currentAttackerIndex], defender,", "isSuperMegaEnraged ? this.getDamage(attacker[currentAttackerIndex], stronger(defender, 1, 4),"], ["Calculator.DynamicBoost(raidMode) : 1)) * (1/4))", "Calculator.DynamicBoost(raidMode) : 1)))"]],
    for: superMega,
  },
  "enrage-moment": {
    says: "The boss enrages when it chooses its next attack, not at once.",
    code: [
      ["if (simGoing && enraged && ((defenderHealth - attackerDamage) / defenderHealth) <= 0.6 && !hasEnraged) {", "if (simGoing && enraged && ((defenderHealth - attackerDamage) / defenderHealth) <= 0.6 && !hasEnraged && defenderDamageStart < 0 && defenderMove === null) {"],
    ],
    for: shadow,
  },
  "below-15": {
    says: "Below 15 % HP a Shadow boss that was enraged stops attacking and never calms down.",
    code: [
      ["((defenderHealth - attackerDamage) / defenderHealth) <= 0.15 && isEnraged", "false"],
      ["if (simGoing && defenderDamageStart == -1) {", "if (simGoing && defenderDamageStart == -1 && !(enraged && isEnraged && (defenderHealth - attackerDamage) / defenderHealth < 0.15)) {"],
    ],
    for: shadow,
  },
  "tier-1-shadow": {
    says: "A tier 1 Shadow boss never enrages.",
    code: [["<= 0.6 && !hasEnraged", "<= 0.6 && !hasEnraged && raidMode !== \"raid-t1-shadow\""]],
    for: (page) => page.raidMode === "raid-t1-shadow",
  },
  "friendship": {
    says: "Friendship bonus as in the game's data (3, 5, 7, 10, 12 %). Theirs is doubled by a setting that is on by default.",
    settings: { doubleFriendshipBonus: "false" },
    for: (page) => Number(page.bonusAttacker[0][3]) > 0,
  },
  "plus-moves": {
    says: 'A "+" move hits early in its animation, as the game\'s data has it. Every other move, and theirs, hits at the end.',
    page: (page) => ({
      ...page,
      chargedMove: page.chargedMove.map((move) => ({ ...move, damageWindowStartMs: PLUS_WINDOW[move.moveId.replace(/_\d$/, "")] ?? (move as any).damageWindowStartMs })),
    }),
    for: (page) => page.chargedMove.some((move) => PLUS_WINDOW[move.moveId.replace(/_\d$/, "")]),
  },
  "mega-last": {
    says: "In a Super Mega Raid the Mega of the team waits in the last place and is sent in, with energy for a charged attack, when the boss enrages; the Pokémon before it are skipped until the next lobby.",
    code: [["isSuperMegaEnraged = true;", `isSuperMegaEnraged = true;
                    if (this.IsMega(attacker[teamCount - 1].pokemonId) && currentAttackerIndex !== teamCount - 1) {
                        currentAttackerIndex = teamCount - 1;
                        attackerFaint = attackerFaint.map((_, i) => i !== teamCount - 1);
                        attackerEnergy[currentAttackerIndex] = -chargedMoveDefender.energyDelta;
                        attackerMove = null;
                        attackerDamageStart = -1;
                    }`]],
    page: (page) => {
      const order = page.attacker.map((p, i) => ({ mega: isMega(p.pokemonId), i })).sort((a, b) => Number(a.mega) - Number(b.mega) || a.i - b.i).map((x) => x.i);
      const sorted = <T>(list: T[]) => order.map((i) => list[i]);
      return { ...page, attacker: sorted(page.attacker), quickMove: sorted(page.quickMove), chargedMove: sorted(page.chargedMove), attackerStats: sorted(page.attackerStats), bonusAttacker: sorted(page.bonusAttacker) };
    },
    for: (page) => superMega(page) && page.attacker.some((p) => isMega(p.pokemonId)),
  },
  "dodge": {
    says: "A dodge costs 0.5 s, not 1 s, and comes in the last 2 s before the hit; until then the Pokémon attacks. The first attack after coming in is never a dodge.",
    code: [
      ["firstDmgReduction = true;\n\n                        attackerDamageStart = -1001;", "firstDmgReduction = true;\n\n                        attackerDamageStart = -501;"],
      ["(projectedDamageDefender + defenderDamage[currentAttackerIndex]) < attackerHealth[currentAttackerIndex]) {", "defenderDamageStart + defenderMove.damageWindowStartMs - time <= 2000 && lastCast === attackerFaints) {"],
      ["attackerChargedAttackUses++;", "attackerChargedAttackUses++;\n                        lastCast = attackerFaints;"],
      ["attackerQuickAttackUses++;", "attackerQuickAttackUses++;\n                        lastCast = attackerFaints;"],
      ["if (attackerEnergy[currentAttackerIndex] >= -chargedMoveAttacker[currentAttackerIndex].energyDelta) {", "if (attackerEnergy[currentAttackerIndex] >= -chargedMoveAttacker[currentAttackerIndex].energyDelta && !(avoids === true && !attackerEvades && defenderDamageStart > -1 && defenderMove?.energyDelta < 0 && defenderDamageStart + defenderMove.damageWindowStartMs - time > 0 && defenderDamageStart + defenderMove.damageWindowStartMs - time <= chargedMoveAttacker[currentAttackerIndex].durationMs)) {"],
    ],
    for: (page) => page.avoidCharged,
  },
} satisfies Record<string, Rule>;

export type RuleName = keyof typeof RULES;
export const RULE_NAMES = Object.keys(RULES) as RuleName[];
const rule = (name: RuleName): Rule => RULES[name];

export const rulesFor = (page: Page): RuleName[] => RULE_NAMES.filter((name) => rule(name).for?.(page) ?? true);

/** The server's estimate for a battle that ended early (`get_effective_combat_time` and `get_effective_deaths` of its summarizer). */
const HELPERS = `
const stronger = (pokemon, attack, defense) => ({ ...pokemon, stats: { ...pokemon.stats, baseAttack: pokemon.stats.baseAttack * attack, baseDefense: pokemon.stats.baseDefense * defense } });
const serverEstimate = (battle, hp, hurt, raidMode) => {
  let done = battle.attackerDamage, all = hp;
  if (raidMode.endsWith("shadow")) {
    // The enraged part, from 60 to 15 % HP, counts three times.
    if (done > 0.4 * hp) done = done < 0.85 * hp ? 0.4 * hp + 3 * (done - 0.4 * hp) : 0.4 * hp + 3 * 0.45 * hp + (done - 0.85 * hp);
    all = 2 * hp;
  }
  const times = all / done;
  return { ...battle, time: Math.round((battle.time - 1) * times) + 1000 * Math.floor(times), attackerFaints: (battle.attackerFaints + hurt) * times, estimated: true };
};
`;

const SOURCE = new URL("../../PoGoAPI.ts", import.meta.url);
let folder = "";
const engines = new Map<string, Promise<Engine>>();

/** This site's calculation with the server's rules `names` in it. */
export function engineWith(names: RuleName[]): Promise<Engine> {
  const changes = names.filter((name) => rule(name).code);
  const key = changes.join("+");
  let engine = engines.get(key);
  if (!engine) engines.set(key, (engine = build(changes, `${engines.size}.ts`)));
  return engine;
}

async function build(names: RuleName[], file: string): Promise<Engine> {
  if (!names.length) return (await import("../../PoGoAPI")).PoGoAPI;
  const source = readFileSync(SOURCE, "utf8").replace(/from "(\.[^"]*)"/g, (_, path) => `from "${new URL(`${path}.ts`, SOURCE).href}"`).replace(/from "@\/([^"]*)"/g, (_, path) => `from "${new URL(`../src/${path}.ts`, SOURCE).href}"`);
  const from = source.indexOf("static async advancedSimulationMultiTeam(");
  const to = source.indexOf("static sumAllElements");
  let body = source.slice(from, to).replace("let partyPowerCounter = 0;", "let entering = false;\n        let nextCharged = false;\n        let lastCast = -1;\n        let partyPowerCounter = 0;");
  for (const name of names) {
    for (const [there, instead] of rule(name).code ?? []) {
      if (body.split(there).length !== 2) throw new Error(`The rule "${name}" does not fit lib/PoGoAPI.ts any more: ${there}`);
      body = body.replace(there, () => instead);
    }
  }
  folder ||= mkdtempSync(join(tmpdir(), "parity-"));
  const path = join(folder, file);
  writeFileSync(path, source.slice(0, from) + body + source.slice(to) + HELPERS);
  return (await import(pathToFileURL(path).href)).PoGoAPI;
}

export function pageWith(page: Page, names: RuleName[]): Page {
  return names.reduce((p, name) => rule(name).page?.(p) ?? p, page);
}

/** Runs `play` with the settings of the rules, then puts the page's own settings back. */
export async function withSettings(names: RuleName[], play: () => Promise<OwnBattle[]>): Promise<OwnBattle[]> {
  const settings = Object.entries(Object.assign({}, ...names.map((name) => rule(name).settings ?? {})) as Record<string, string>);
  const before = settings.map(([key]) => [key, localStorage.getItem(key)] as const);
  settings.forEach(([key, value]) => localStorage.setItem(key, value));
  try {
    return await play();
  } finally {
    before.forEach(([key, value]) => (value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value)));
  }
}
