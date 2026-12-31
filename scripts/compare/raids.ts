/**
 * Plays the same raids on both engines and prints a table. See docs/COMPARISON.md.
 * Asks one question after the other.
 */
import { PoGoAPI } from "../../lib/PoGoAPI";
import { ownRaidSummary, raidFromPage, simulateRaid, type RaidPage } from "../../lib/pokebattler";
import { loadGameData, mean, pct, row, ownRuns, type GameData } from "./common";

type Case = {
  name: string;
  team: string; // "ID fast charged [level]" separated by "|", repeated to fill six
  boss: string; // "ID fast charged"
  mode: string;
  trainers?: number;
  weather?: string;
  friendship?: number;
  dodge?: boolean;
  party?: boolean;
  boost?: string;
  size?: number;
  relobby?: number;
};

const RAIKOU = "RAIKOU_SHADOW_FORM THUNDER_SHOCK_FAST WILD_CHARGE";
const RAYQUAZA = "RAYQUAZA_MEGA DRAGON_TAIL_FAST DRAGON_ASCENT";
const METAGROSS = "METAGROSS_SHADOW_FORM BULLET_PUNCH_FAST METEOR_MASH";
const TYRANITAR = "TYRANITAR_SHADOW_FORM SMACK_DOWN_FAST STONE_EDGE";
const MAMOSWINE = "MAMOSWINE_SHADOW_FORM POWDER_SNOW_FAST AVALANCHE";
const MACHAMP = "MACHAMP COUNTER_FAST DYNAMIC_PUNCH";
const TERRAKION = "TERRAKION DOUBLE_KICK_FAST SACRED_SWORD";
const KARTANA = "KARTANA RAZOR_LEAF_FAST LEAF_BLADE";
const MEWTWO = "MEWTWO PSYCHO_CUT_FAST PSYSTRIKE";
const RESHIRAM = "RESHIRAM FIRE_FANG_FAST FUSION_FLARE";

export const CASES: Case[] = [
  { name: "Kyogre, solo", team: RAIKOU, boss: "KYOGRE WATERFALL_FAST SURF", mode: "raid-t5" },
  { name: "Kyogre, 3 trainers", team: RAIKOU, boss: "KYOGRE WATERFALL_FAST SURF", mode: "raid-t5", trainers: 3 },
  { name: "Kyogre, 3 trainers, rain", team: RAIKOU, boss: "KYOGRE WATERFALL_FAST THUNDER", mode: "raid-t5", trainers: 3, weather: "RAINY" },
  { name: "Kyogre, 3 trainers, Party Power", team: RAIKOU, boss: "KYOGRE WATERFALL_FAST SURF", mode: "raid-t5", trainers: 3, party: true },
  { name: "Kyogre, 3 trainers, dodging", team: RAIKOU, boss: "KYOGRE WATERFALL_FAST HYDRO_PUMP", mode: "raid-t5", trainers: 3, dodge: true },
  { name: "Kyogre, 3 trainers, best friends", team: RAIKOU, boss: "KYOGRE WATERFALL_FAST SURF", mode: "raid-t5", trainers: 3, friendship: 4 },
  { name: "Rayquaza, 2 trainers", team: MAMOSWINE, boss: "RAYQUAZA DRAGON_TAIL_FAST OUTRAGE", mode: "raid-t5", trainers: 2 },
  { name: "Rayquaza, solo", team: MAMOSWINE, boss: "RAYQUAZA AIR_SLASH_FAST AERIAL_ACE", mode: "raid-t5" },
  { name: "Giratina Origin, 4 trainers", team: TYRANITAR, boss: "GIRATINA_ORIGIN_FORM SHADOW_CLAW_FAST SHADOW_BALL", mode: "raid-t5", trainers: 4 },
  { name: "Dialga, 3 trainers", team: TERRAKION, boss: "DIALGA DRAGON_BREATH_FAST IRON_HEAD", mode: "raid-t5", trainers: 3 },
  { name: "Dialga, 3 trainers, Blade", team: TERRAKION, boss: "DIALGA DRAGON_BREATH_FAST IRON_HEAD", mode: "raid-t5", trainers: 3, boost: "blade" },
  { name: "Dialga, 3 trainers, Bash", team: TERRAKION, boss: "DIALGA DRAGON_BREATH_FAST IRON_HEAD", mode: "raid-t5", trainers: 3, boost: "bash" },
  { name: "Lugia, 4 trainers", team: RAIKOU, boss: "LUGIA DRAGON_TAIL_FAST SKY_ATTACK", mode: "raid-t5", trainers: 4 },
  { name: "Mewtwo, 5 trainers, level 30", team: "TYRANITAR BITE_FAST CRUNCH 30", boss: "MEWTWO CONFUSION_FAST PSYSTRIKE", mode: "raid-t5", trainers: 5 },
  { name: "Mewtwo, 1 Pokémon, solo", team: "TYRANITAR BITE_FAST CRUNCH 50", boss: "MEWTWO CONFUSION_FAST FOCUS_BLAST", mode: "raid-t5", size: 1 },
  { name: "Xerneas, 4 trainers, mixed team", team: `${METAGROSS}|${MEWTWO}|${MACHAMP}`, boss: "XERNEAS TACKLE_FAST MOONBLAST", mode: "raid-t5", trainers: 4 },
  { name: "Terrakion, 3 trainers, Mega Rayquaza", team: `${RAYQUAZA}|${METAGROSS}`, boss: "TERRAKION ZEN_HEADBUTT_FAST ROCK_SLIDE", mode: "raid-t5", trainers: 3 },
  { name: "Groudon, 3 trainers, Primal Kyogre", team: "KYOGRE_PRIMAL WATERFALL_FAST ORIGIN_PULSE|KYOGRE WATERFALL_FAST ORIGIN_PULSE", boss: "GROUDON MUD_SHOT_FAST EARTHQUAKE", mode: "raid-t5", trainers: 3 },
  { name: "Tyranitar T3, solo", team: MACHAMP, boss: "TYRANITAR BITE_FAST CRUNCH", mode: "raid-t3" },
  { name: "Alolan Marowak T3, solo", team: TYRANITAR, boss: "MAROWAK_ALOLA_FORM FIRE_SPIN_FAST SHADOW_BALL", mode: "raid-t3" },
  { name: "Machamp T3, solo, wind", team: MEWTWO, boss: "MACHAMP COUNTER_FAST CLOSE_COMBAT", mode: "raid-t3", weather: "WINDY" },
  { name: "Shinx T1, solo", team: "GARCHOMP MUD_SHOT_FAST EARTH_POWER 30", boss: "SHINX SPARK_FAST DISCHARGE", mode: "raid-t1" },
  { name: "Snorlax T4, 2 trainers", team: MACHAMP, boss: "SNORLAX LICK_FAST BODY_SLAM", mode: "raid-t4", trainers: 2 },
  { name: "Mega Charizard Y, 2 trainers", team: TYRANITAR, boss: "CHARIZARD_MEGA_Y FIRE_SPIN_FAST BLAST_BURN", mode: "raid-mega", trainers: 2 },
  { name: "Mega Venusaur, solo", team: `${RESHIRAM}|${MEWTWO}`, boss: "VENUSAUR_MEGA VINE_WHIP_FAST FRENZY_PLANT", mode: "raid-mega" },
  { name: "Mega Latios, 4 trainers", team: MAMOSWINE, boss: "LATIOS_MEGA DRAGON_BREATH_FAST DRAGON_CLAW", mode: "raid-mega-leg", trainers: 4 },
  { name: "Primal Groudon, 4 trainers", team: "KYOGRE WATERFALL_FAST ORIGIN_PULSE", boss: "GROUDON_PRIMAL MUD_SHOT_FAST PRECIPICE_BLADES", mode: "raid-primal", trainers: 4 },
  { name: "Hoopa Unbound, Elite, 6 trainers", team: "SCIZOR FURY_CUTTER_FAST X_SCISSOR|MACHAMP COUNTER_FAST DYNAMIC_PUNCH", boss: "HOOPA_UNBOUND_FORM CONFUSION_FAST PSYCHIC", mode: "raid-elite", trainers: 6 },
  { name: "Shadow Beldum T1, solo", team: "GARCHOMP MUD_SHOT_FAST EARTH_POWER 35", boss: "BELDUM_SHADOW_FORM TAKE_DOWN_FAST STRUGGLE", mode: "raid-t1-shadow" },
  { name: "Shadow Lapras T3, 2 trainers", team: MACHAMP, boss: "LAPRAS_SHADOW_FORM FROST_BREATH_FAST ICE_BEAM", mode: "raid-t3-shadow", trainers: 2 },
  { name: "Shadow Raikou T5, 4 trainers", team: "GARCHOMP MUD_SHOT_FAST EARTH_POWER", boss: "RAIKOU_SHADOW_FORM THUNDER_SHOCK_FAST WILD_CHARGE", mode: "raid-t5-shadow", trainers: 4 },
  { name: "Shadow Latias T5, 8 trainers", team: `${MAMOSWINE}|${KARTANA}`, boss: "LATIAS_SHADOW_FORM DRAGON_BREATH_FAST PSYCHIC", mode: "raid-t5-shadow", trainers: 8 },
  { name: "Mega Mewtwo Y, Super Mega, 10 trainers", team: "TYRANITAR_MEGA BITE_FAST CRUNCH|TYRANITAR_SHADOW_FORM BITE_FAST CRUNCH", boss: "MEWTWO_MEGA_Y CONFUSION_FAST PSYCHIC", mode: "raid-t7-supermega", trainers: 10 },
  { name: "Mega Mewtwo X, Super Mega, 16 trainers", team: "RAYQUAZA_MEGA DRAGON_TAIL_FAST DRAGON_ASCENT|MEWTWO_SHADOW_FORM PSYCHO_CUT_FAST PSYSTRIKE", boss: "MEWTWO_MEGA_X CONFUSION_FAST PSYCHIC", mode: "raid-t7-supermega", trainers: 16 },
];

export function toPage(c: Case, data: GameData): RaidPage & { teamStats: number[][] } {
  const list = c.team.split("|").map((t) => t.split(" "));
  const size = c.size ?? 6;
  const slots = Array.from({ length: size }, (_, i) => list[i % list.length]);
  const [boss, bossFast, bossCharged] = c.boss.split(" ");
  const stats = slots.map((s) => [Number(s[3] ?? 40), 15, 15, 15]);
  const weather = c.weather ?? "EXTREME";
  return {
    attacker: slots.map((s) => data.pokemon(s[0])),
    defender: data.pokemon(boss),
    quickMove: slots.map((s) => data.move(s[1])),
    chargedMove: slots.map((s) => data.move(s[2])),
    quickMoveDefender: data.move(bossFast),
    chargedMoveDefender: data.move(bossCharged),
    attackerStats: stats,
    teamStats: stats,
    defenderStats: [40, 15, 15, 15],
    raidMode: c.mode,
    bonusAttacker: slots.map(() => [weather, false, false, c.friendship ?? 0]),
    boost: c.boost ?? "none",
    relobbyTime: c.relobby ?? 8,
    peopleCount: c.trainers ?? 1,
    partyPower: c.party ?? false,
    avoidCharged: c.dodge ?? false,
  };
}

export async function ownRaid(page: ReturnType<typeof toPage>, types: unknown) {
  const result = await PoGoAPI.advancedSimulationMultiTeam(
    page.attacker, page.defender, page.quickMove, page.chargedMove, page.quickMoveDefender, page.chargedMoveDefender,
    page.attackerStats, page.defenderStats, page.raidMode, page.bonusAttacker, [page.bonusAttacker[0][0], false, false, 0],
    6, types, page.avoidCharged, page.relobbyTime, page.raidMode.endsWith("shadow"), page.peopleCount, page.partyPower, page.boost, false,
  );
  return ownRaidSummary(result, page.raidMode, page.peopleCount);
}

async function main() {
  const data = await loadGameData();
  // Like with like: the server has the normal friendship bonus.
  localStorage.setItem("doubleFriendshipBonus", "false");
  console.log("| # | Raid | Time to win: Pokebattler | PokeChespin | Difference | Damage in the timer (%) | Fainted per trainer |");
  console.log("|---|---|---|---|---|---|---|");
  const differences: number[] = [];
  for (const [i, c] of CASES.entries()) {
    const page = toPage(c, data);
    const server = await simulateRaid(raidFromPage(page), { kind: "compare" });
    const own = await ownRuns(() => ownRaid(page, data.types));
    const time = mean(own.map((o) => o.timeToWinMs));
    const difference = (time - server.timeToWinMs) / server.timeToWinMs;
    differences.push(difference);
    console.log(row([
      i + 1, c.name,
      `${(server.timeToWinMs / 1000).toFixed(0)} s`, `${(time / 1000).toFixed(0)} s`, pct(difference),
      `${((server.damage / server.bossHp) * 100).toFixed(0)} / ${((mean(own.map((o) => o.damage)) / server.bossHp) * 100).toFixed(0)}`,
      `${server.deaths.toFixed(1)} / ${mean(own.map((o) => o.deaths)).toFixed(1)}`,
    ]));
  }
  const sizes = differences.map(Math.abs).sort((a, b) => a - b);
  console.log(`\nMedian difference ${pct(sizes[Math.floor(sizes.length / 2)])}, within 10 %: ${sizes.filter((d) => d <= 0.1).length} of ${sizes.length}`);
}

if (process.argv[2] === "raids") await main();
