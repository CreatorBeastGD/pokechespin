/**
 * Four bots with the teams that lib/max-team.ts chooses, against four copies of one usual team.
 *   npx tsx multiplayer/test/role-teams.ts [battles]
 * Each boss is played in a process of its own.
 */
import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { gunzipSync } from "node:zlib";
import { botTeams, type MaxBattle, type TeamRole } from "../../lib/max-team";
import { ownRule } from "../../lib/multiplayer/bots";
import { createBattle, isOver, step } from "../../lib/multiplayer/engine";
import type { BattleSetup, TeamMember } from "../../lib/multiplayer/types";

const BOSSES: [string, string, string, string][] = [
  ["raid-t3-dmax", "CRYOGONAL", "AURORA_BEAM", "NIGHT_SLASH"],
  ["raid-t4-dmax", "TOXTRICITY", "POWER_UP_PUNCH", "WILD_CHARGE"],
  ["raid-t5-dmax", "RAIKOU", "THUNDERBOLT", "WILD_CHARGE"],
  ["raid-t5-dmax", "LUGIA", "AEROBLAST", "HYDRO_PUMP"],
  ["raid-t6-gmax", "INTELEON_GIGANTAMAX", "WATER_PULSE", "SHADOW_BALL"],
  ["raid-t6-gmax", "SNORLAX_GIGANTAMAX", "BODY_SLAM", "EARTHQUAKE"],
];
const STRENGTHS = [[30, 1], [40, 2], [50, 3]];
const ROLES: TeamRole[] = ["attack", "tank", "heal", "attack"];
const USUAL = [["METAGROSS", "BULLET_PUNCH_FAST", "METEOR_MASH"], ["CHARIZARD", "FIRE_SPIN_FAST", "BLAST_BURN"], ["BLISSEY", "POUND_FAST", "HYPER_BEAM"]];
const [battles = "20", only] = process.argv.slice(2);

function play(setup: BattleSetup, data: any): string {
  let won = 0, seconds = 0, left = 0;
  for (let seed = 1; seed <= Number(battles); seed++) {
    let battle = createBattle({ ...setup, seed }, data);
    while (!isOver(battle.state)) battle = step(battle, setup.seats.flatMap((_, seat) => ownRule(battle, seat) ?? [])).battle;
    won += Number(battle.state.stage === "won");
    seconds += battle.state.t / 1000;
    left += battle.state.boss.hp / battle.state.boss.maxHp;
  }
  const mean = (sum: number, factor = 1) => ((factor * sum) / Number(battles)).toFixed(0);
  return `${mean(won, 100).padStart(3)} % won, ${mean(seconds).padStart(3)} s, boss ${mean(left, 100).padStart(2)} % left`;
}

function one([raidMode, pokemonId, fastMove, chargedMove]: (typeof BOSSES)[number]) {
  const data = JSON.parse(gunzipSync(readFileSync(new URL("../../lib/test/max-game-data.json.gz", import.meta.url))).toString());
  const battle: MaxBattle = { raidMode, weather: "EXTREME", boss: { pokemonId, fastMove, chargedMove } };
  for (const [level, maxLevel] of STRENGTHS) {
    const teams = botTeams(battle, level, maxLevel, data);
    const usual = USUAL.map(([id, fast, charged]): TeamMember => ({ pokemonId: id, fastMove: fast, chargedMove: charged, secondChargedMove: null, stats: [level, 15, 15, 15], maxMoves: [maxLevel, maxLevel, maxLevel] }));
    const withTeams = (team: (role: TeamRole) => TeamMember[]): BattleSetup => ({ kind: "max", ...battle, seed: 1, seats: ROLES.map((role) => ({ name: "", bot: true, role, team: team(role), friendship: 0 })) });
    console.log(`${pokemonId.padEnd(20)} ${level}/${maxLevel}   roles ${play(withTeams((role) => teams[role]), data)}   copies ${play(withTeams(() => usual), data)}`);
  }
}

if (only !== undefined) one(BOSSES[Number(only)]);
else {
  const run = promisify(execFile);
  const parts = BOSSES.map((_, i) => run(process.execPath, ["--import", "tsx", fileURLToPath(import.meta.url), battles, String(i)]));
  Promise.all(parts).then((done) => console.log(done.map((part) => part.stdout.trimEnd()).join("\n")), (error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
