/**
 * The Max battles that both engines play, as addresses of the Dynamax page. One line per battle:
 * a team is "ID FAST CHARGED[+SECOND] attack/guard/spirit [level]", three per trainer.
 */
import type { Case } from "./store";

const CHA = "CHARIZARD FIRE_SPIN_FAST BLAST_BURN";
const CINDER = "CINDERACE_GIGANTAMAX FIRE_SPIN_FAST BLAST_BURN 3/0/0";
const RILLA = "RILLABOOM_GIGANTAMAX SCRATCH_FAST GRASS_KNOT 3/0/0";
const INTEL = "INTELEON_GIGANTAMAX WATER_GUN_FAST HYDRO_CANNON 3/0/0";
const GENGAR = "GENGAR_GIGANTAMAX LICK_FAST SHADOW_BALL 3/0/0";
const TOX = "TOXTRICITY_AMPED_GIGANTAMAX SPARK_FAST WILD_CHARGE 3/0/0";
const LAPRAS = "LAPRAS_GIGANTAMAX WATER_GUN_FAST ICE_BEAM 3/0/0";
const BLISSEY = "BLISSEY POUND_FAST HYPER_BEAM 1/3/3";
const SNOR = "SNORLAX LICK_FAST BODY_SLAM 1/3/0";
const META = "METAGROSS BULLET_PUNCH_FAST METEOR_MASH 3/3/0";
const EXCA = "EXCADRILL MUD_SLAP_FAST DRILL_RUN 3/0/0";
const ZACIAN = "ZACIAN_CROWNED_SWORD_FORM METAL_CLAW_FAST CLOSE_COMBAT 3/0/0";
const ZAMA = "ZAMAZENTA_CROWNED_SHIELD_FORM METAL_CLAW_FAST CLOSE_COMBAT 1/3/0";
const VENU = "VENUSAUR VINE_WHIP_FAST FRENZY_PLANT 2/1/1";
const GRUBBIN = "GREEDENT TACKLE_FAST BODY_SLAM 1/1/1 30";
const ETER = "ETERNATUS DRAGON_TAIL_FAST DYNAMAX_CANNON 3/0/0";
const LATIOS = "LATIOS DRAGON_BREATH_FAST DRAGON_CLAW 3/0/0";

const same = (pokemon: string) => [pokemon, pokemon, pokemon];
type Options = {
  strategy?: string[];
  weather?: string;
  friendship?: number[];
  shroom?: number[];
  effect?: string[];
  helpers?: number;
  energy?: boolean;
  custom?: { hp: number; cpm: number; attack: number; energy: number };
};

const cases: Case[] = [];
const four = <T>(values: T[] | undefined, other: T) => Array.from({ length: 4 }, (_, i) => values?.[i] ?? other).join(",");

function add(name: string, mode: string, boss: string, teams: string[][], options: Options = {}) {
  const [id, spread, target] = boss.split(" ");
  const params = new URLSearchParams({ num_members: String(teams.length), raid_mode: mode, weather: options.weather ?? "EXTREME" });
  teams.forEach((team, i) =>
    team.forEach((text, j) => {
      const [pokemon, fast, charged, max = "1/0/0", level = "40"] = text.split(" ");
      const [first, second] = charged.split("+");
      const place = `${i + 1}${j + 1}`;
      params.set(`attacker${place}`, pokemon);
      params.set(`attacker_fast_attack${place}`, fast);
      params.set(`attacker_cinematic_attack${place}`, first);
      if (second) params.set(`attacker_cinematic_attack${place}_2`, second);
      params.set(`attacker_stats${place}`, `${level},15,15,15`);
      params.set(`attacker_max_moves${place}`, max.replaceAll("/", ","));
    }),
  );
  params.set("defender", id);
  params.set("defender_fast_attack", spread);
  params.set("defender_cinematic_attack", target);
  params.set("strategy", four(options.strategy, "dmg"));
  params.set("shroom", Array.from({ length: 4 }, (_, i) => String(options.shroom?.includes(i) ?? false)).join(","));
  params.set("adv_effect", four(options.effect, "none"));
  params.set("friendship", four(options.friendship, 0));
  params.set("prioritise_energy", String(options.energy ?? false));
  params.set("helper_bonus", String(options.helpers ?? 0));
  const { custom } = options;
  if (custom) {
    params.set("custom_hp", String(custom.hp));
    params.set("custom_cpm", String(custom.cpm));
    params.set("custom_atk_mult", String(custom.attack));
    params.set("custom_energy_gain_mult", String(custom.energy));
  }
  cases.push({ name, address: `https://pokechespin.net/dynamax?${params}` });
}

const T1 = ["raid-t1-dmax", "GROOKEY GRASS_KNOT ENERGY_BALL"] as const;
const T2 = ["raid-t2-dmax", "MACHOP CROSS_CHOP BRICK_BREAK"] as const;
const T3 = ["raid-t3-dmax", "CRYOGONAL AURORA_BEAM NIGHT_SLASH"] as const;
const T4 = ["raid-t4-dmax", "TOXTRICITY POWER_UP_PUNCH WILD_CHARGE"] as const;
const T5 = ["raid-t5-dmax", "RAIKOU THUNDERBOLT WILD_CHARGE"] as const;
const T6 = ["raid-t6-gmax", "INTELEON_GIGANTAMAX WATER_PULSE SHADOW_BALL"] as const;

// Every tier with three times the same Pokémon: no choice of Pokémon can make a difference here.
add("same-t1", ...T1, [same(`${CHA} 1/0/0`)]);
add("same-t2", ...T2, [same(`${CHA} 2/0/0`)]);
add("same-t3", ...T3, [same(`${CHA} 3/0/0`)]);
add("same-t3-four", ...T3, Array(4).fill(same(`${CHA} 3/0/0`)));
add("same-t4-two", ...T4, Array(2).fill(same(EXCA)));
add("same-t4-four", ...T4, Array(4).fill(same(EXCA)));
add("same-t5-one", ...T5, [same(EXCA)]);
add("same-t5-four", ...T5, Array(4).fill(same(EXCA)));
add("same-t6-four", ...T6, Array(4).fill(same(RILLA)));
add("same-t6-three", ...T6, Array(3).fill(same(TOX)));

// A real team: an attacker and two defenders, or a guard, or a healer.
const DPS = [RILLA, BLISSEY, META];
add("team-t1", ...T1, [[`${CHA} 1/0/0`, GRUBBIN, VENU]]);
add("team-t2", ...T2, [[GENGAR, VENU, GRUBBIN]]);
add("team-t2-two", ...T2, [[GENGAR, VENU, GRUBBIN], [VENU, GRUBBIN, GENGAR]]);
add("team-t3", ...T3, [[CINDER, META, BLISSEY]]);
add("team-t3-tank", ...T3, [[CINDER, META, BLISSEY]], { strategy: ["tank"] });
add("team-t3-heal", ...T3, [[CINDER, META, BLISSEY]], { strategy: ["heal"] });
add("team-t4-two", ...T4, [[EXCA, SNOR, BLISSEY], [EXCA, SNOR, BLISSEY]]);
add("team-t4-four", ...T4, Array(4).fill([EXCA, SNOR, BLISSEY]), { strategy: ["dmg", "dmg", "tank", "heal"] });
add("team-t5-raikou", ...T5, Array(4).fill([EXCA, VENU, BLISSEY]));
add("team-t5-raikou-roles", ...T5, Array(4).fill([EXCA, VENU, BLISSEY]), { strategy: ["dmg", "dmg", "tank", "heal"] });
add("team-t5-moltres", "raid-t5-dmax", "MOLTRES OVERHEAT ANCIENT_POWER", Array(4).fill([INTEL, BLISSEY, META]), { strategy: ["dmg", "dmg", "tank", "tank"] });
add("team-t5-zapdos", "raid-t5-dmax", "ZAPDOS DRILL_PECK ZAP_CANNON", Array(3).fill([LAPRAS, META, BLISSEY]));
add("team-t5-articuno", "raid-t5-dmax", "ARTICUNO BLIZZARD ICY_WIND", Array(3).fill([CINDER, META, LAPRAS]));
add("team-t5-suicune", "raid-t5-dmax", "SUICUNE HYDRO_PUMP ICE_BEAM", Array(4).fill([TOX, LAPRAS, BLISSEY]), { strategy: ["dmg", "dmg", "dmg", "tank"] });
add("team-t5-latios", "raid-t5-dmax", "LATIOS DRAGON_CLAW PSYCHIC", Array(4).fill([GENGAR, META, BLISSEY]));
add("team-t5-lugia", "raid-t5-dmax", "LUGIA FUTURESIGHT SKY_ATTACK", Array(4).fill([GENGAR, META, BLISSEY]), { strategy: ["dmg", "dmg", "tank", "heal"] });
add("team-t5-unlisted", "raid-t5-dmax", "MEWTWO PSYCHIC FOCUS_BLAST", Array(4).fill([GENGAR, META, BLISSEY]));

// Gigantamax.
add("gmax-inteleon", ...T6, Array(4).fill(DPS));
add("gmax-inteleon-tanks", ...T6, Array(4).fill(DPS), { strategy: ["tank", "tank", "tank", "tank"] });
add("gmax-inteleon-heal", ...T6, Array(4).fill(DPS), { strategy: ["dmg", "dmg", "dmg", "heal"] });
add("gmax-inteleon-roles", ...T6, Array(4).fill(DPS), { strategy: ["dmg", "dmg", "tank", "heal"] });
add("gmax-inteleon-mixed", ...T6, [DPS, [TOX, SNOR, BLISSEY], [ZACIAN, ZAMA, BLISSEY], [ETER, LAPRAS, META]], { strategy: ["dmg", "dmg", "tank", "heal"] });
add("gmax-inteleon-two", ...T6, Array(2).fill(DPS));
add("gmax-charizard", "raid-t6-gmax", "CHARIZARD_GIGANTAMAX OVERHEAT DRAGON_CLAW", Array(4).fill([INTEL, LAPRAS, BLISSEY]));
add("gmax-venusaur", "raid-t6-gmax", "VENUSAUR_GIGANTAMAX SOLAR_BEAM SLUDGE_BOMB", Array(4).fill([CINDER, META, `${CHA} 3/1/0`]));
add("gmax-blastoise", "raid-t6-gmax", "BLASTOISE_GIGANTAMAX HYDRO_PUMP FLASH_CANNON", Array(4).fill([RILLA, LAPRAS, BLISSEY]));
add("gmax-gengar", "raid-t6-gmax", "GENGAR_GIGANTAMAX SHADOW_BALL SLUDGE_BOMB", Array(4).fill([LATIOS, META, BLISSEY]), { strategy: ["dmg", "dmg", "tank", "tank"] });
add("gmax-snorlax", "raid-t6-gmax", "SNORLAX_GIGANTAMAX EARTHQUAKE BODY_SLAM", Array(4).fill(["MACHAMP_GIGANTAMAX COUNTER_FAST DYNAMIC_PUNCH 3/0/0", META, BLISSEY]));
add("gmax-machamp", "raid-t6-gmax", "MACHAMP_GIGANTAMAX CROSS_CHOP ROCK_SLIDE", Array(4).fill([GENGAR, VENU, "LATIAS DRAGON_BREATH_FAST OUTRAGE 3/3/0"]));
add("gmax-meowth", "raid-t6-gmax", "MEOWTH_GIGANTAMAX DIG NIGHT_SLASH", Array(4).fill(["MACHAMP_GIGANTAMAX COUNTER_FAST DYNAMIC_PUNCH 3/0/0", META, ZAMA]));
add("gmax-unlisted", "raid-t6-gmax", "HATTERENE_GIGANTAMAX PSYCHIC DAZZLING_GLEAM", Array(4).fill([META, META, META]));
add("gmax-eternamax", "raid-t6-gmax", "ETERNATUS_ETERNAMAX_FORM SLUDGE_BOMB DYNAMAX_CANNON", Array(4).fill([META, EXCA, BLISSEY]));

// Max move levels, one at a time.
for (const level of [1, 2, 3]) add(`attack-level-${level}`, ...T3, Array(2).fill(same(`${CHA} ${level}/0/0`)));
for (const level of [1, 2, 3]) add(`guard-level-${level}`, ...T5, Array(4).fill(same(`METAGROSS BULLET_PUNCH_FAST METEOR_MASH 3/${level}/0`)), { strategy: ["dmg", "dmg", "tank", "tank"] });
for (const level of [1, 2, 3]) add(`spirit-level-${level}`, ...T5, Array(4).fill([EXCA, `BLISSEY POUND_FAST HYPER_BEAM 1/0/${level}`, VENU]), { strategy: ["dmg", "dmg", "dmg", "heal"] });
add("level-50", ...T5, Array(4).fill([`${EXCA} 50`, `${VENU} 50`, `${BLISSEY} 50`]));
add("level-25", ...T3, Array(4).fill([`${CHA} 1/0/0 25`, `${VENU} 25`, `${BLISSEY} 25`]));
add("two-charged", ...T4, Array(3).fill(same("EXCADRILL MUD_SLAP_FAST ROCK_SLIDE+DRILL_RUN 3/0/0")));

// What a trainer brings.
add("weather-sunny", ...T3, Array(2).fill(same(`${CHA} 3/0/0`)), { weather: "SUNNY" });
add("weather-rainy-boss", ...T6, Array(4).fill(DPS), { weather: "RAINY" });
add("friendship-4", ...T3, Array(2).fill(same(`${CHA} 3/0/0`)), { friendship: [4, 4] });
add("friendship-mixed", ...T6, Array(4).fill(DPS), { friendship: [4, 3, 1, 0] });
add("shroom", ...T3, Array(2).fill(same(`${CHA} 3/0/0`)), { shroom: [0] });
add("shroom-all", ...T6, Array(4).fill(DPS), { shroom: [0, 1, 2, 3] });
add("effect-blade", ...T3, Array(2).fill(same(`${CHA} 3/0/0`)), { effect: ["blade", "blade"] });
add("effect-bash", ...T5, Array(4).fill(same(EXCA)), { effect: ["bash", "bash", "bash", "bash"] });
add("effect-cannon", ...T5, Array(4).fill([EXCA, VENU, BLISSEY]), { effect: ["cannon", "cannon", "cannon", "cannon"], strategy: ["dmg", "dmg", "tank", "heal"] });
add("effect-cannon-low", ...T3, Array(2).fill(same(`${CHA} 1/0/0`)), { effect: ["cannon", "cannon"] });
add("custom-dmax", "raid-custom-dmax", "RAIKOU THUNDERBOLT WILD_CHARGE", Array(4).fill([EXCA, VENU, BLISSEY]), { custom: { hp: 25000, cpm: 0.8, attack: 1.5, energy: 4 } });
add("custom-gmax", "raid-custom-gmax", "INTELEON_GIGANTAMAX WATER_PULSE SHADOW_BALL", Array(4).fill(DPS), { custom: { hp: 90000, cpm: 0.85, attack: 0.9, energy: 15 } });
// The server has neither of these.
add("helpers-5", ...T5, Array(4).fill([EXCA, VENU, BLISSEY]), { helpers: 5 });
add("helpers-15", ...T6, Array(4).fill(DPS), { helpers: 15 });
add("prioritise-energy", ...T6, Array(4).fill(DPS), { energy: true });

export const maxCases = cases;
