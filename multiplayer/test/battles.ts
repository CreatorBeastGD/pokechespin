/** Game data and lobbies for the tests. The data is a part of the public lists, as PoGoAPI loads them. */
import gameData from "./game-data.json";
import type { GameData } from "../../lib/multiplayer/engine";
import type { BattleSetup, Seat, TeamMember } from "../../lib/multiplayer/types";

export const data = gameData as unknown as GameData;

/** "ID FAST CHARGED[+SECOND] attack/guard/spirit [level]" */
export function member(text: string): TeamMember {
  const [pokemonId, fastMove, charged, max = "1/0/0", level = "40"] = text.split(" ");
  const [chargedMove, secondChargedMove = null] = charged.split("+");
  return { pokemonId, fastMove, chargedMove, secondChargedMove, stats: [Number(level), 15, 15, 15], maxMoves: max.split("/").map(Number) as [number, number, number] };
}

export const seat = (team: string[], change: Partial<Seat> = {}): Seat => ({ name: "", bot: true, role: "attack", team: team.map(member), friendship: 0, ...change });

export function setup(raidMode: string, boss: string, seats: Seat[], change: Partial<BattleSetup> = {}): BattleSetup {
  const [pokemonId, fastMove, chargedMove] = boss.split(" ");
  return { kind: "max", raidMode, boss: { pokemonId, fastMove, chargedMove }, weather: "EXTREME", helpers: 0, seats, seed: 1, ...change };
}

export const EXCA = "EXCADRILL MUD_SLAP_FAST DRILL_RUN 3/0/0";
export const META = "METAGROSS BULLET_PUNCH_FAST METEOR_MASH 3/3/0";
export const BLISSEY = "BLISSEY POUND_FAST HYPER_BEAM 1/3/3";
export const SNORLAX = "SNORLAX LICK_FAST BODY_SLAM 1/3/0";
export const VENUSAUR = "VENUSAUR VINE_WHIP_FAST FRENZY_PLANT 2/1/1";
export const RILLABOOM = "RILLABOOM_GIGANTAMAX SCRATCH_FAST GRASS_KNOT 3/0/0";
export const GENGAR = "GENGAR_GIGANTAMAX LICK_FAST SHADOW_BALL 3/0/0";
export const CINDERACE = "CINDERACE_GIGANTAMAX FIRE_SPIN_FAST BLAST_BURN 3/0/0";

export const RAIKOU = ["raid-t5-dmax", "RAIKOU THUNDERBOLT WILD_CHARGE"] as const;
export const TOXTRICITY = ["raid-t4-dmax", "TOXTRICITY POWER_UP_PUNCH WILD_CHARGE"] as const;
export const CRYOGONAL = ["raid-t3-dmax", "CRYOGONAL AURORA_BEAM NIGHT_SLASH"] as const;
export const LATIOS = ["raid-t5-dmax", "LATIOS DRAGON_CLAW PSYCHIC"] as const;
export const INTELEON = ["raid-t6-gmax", "INTELEON_GIGANTAMAX WATER_PULSE SHADOW_BALL"] as const;

/** The five lobbies that compare.ts plays in both simulators. */
export const LOBBIES: Record<string, BattleSetup> = {
  "Cryogonal, 1 player": setup(...CRYOGONAL, [seat([CINDERACE, META, BLISSEY])]),
  "Toxtricity, 4 players with roles": setup(...TOXTRICITY, [seat([EXCA, SNORLAX, BLISSEY]), seat([EXCA, SNORLAX, BLISSEY]), seat([EXCA, SNORLAX, BLISSEY], { role: "tank" }), seat([EXCA, SNORLAX, BLISSEY], { role: "heal" })]),
  "Raikou, 4 players with roles": setup(...RAIKOU, [seat([EXCA, VENUSAUR, BLISSEY]), seat([EXCA, VENUSAUR, BLISSEY]), seat([EXCA, VENUSAUR, BLISSEY], { role: "tank" }), seat([EXCA, VENUSAUR, BLISSEY], { role: "heal" })]),
  "Latios, 4 attackers": setup(...LATIOS, Array.from({ length: 4 }, () => seat([GENGAR, META, BLISSEY]))),
  "Gigantamax Inteleon, 4 players": setup(...INTELEON, Array.from({ length: 4 }, () => seat([RILLABOOM, BLISSEY, META]))),
};
