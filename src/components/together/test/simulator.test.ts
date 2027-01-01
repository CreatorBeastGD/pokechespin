import assert from "node:assert/strict";
import { test } from "node:test";
import { BLISSEY, CINDERACE, CRYOGONAL, META, data, seat, setup } from "../../../../multiplayer/test/battles";
import { createBattle } from "../../../../lib/multiplayer/engine";
import { fromAnswer, toFight } from "../simulator";

const lobby = setup(...CRYOGONAL, [seat([CINDERACE, META, BLISSEY], { role: undefined }), seat([CINDERACE, META, BLISSEY], { role: "heal", friendship: 4, mushroom: true }), seat([CINDERACE, META, BLISSEY], { role: "tank", adventureEffect: "cannon" })], { weather: "CLOUDY" });

test("the question for the simulator", () => {
  const { values } = createBattle(lobby, data);
  const fight = toFight(lobby, values) as any;
  assert.equal(fight.attackers.length, 3);
  assert.equal(fight.assistants.length, 2);
  assert.equal(fight.defenders[0].boss, "RAID_LEVEL_3_MAX");
  assert.deepEqual([fight.defenders[0].move1, fight.defenders[0].move2], ["AURORA_BEAM", "NIGHT_SLASH"]);
  assert.equal(fight.resolvedBossStats.hp, values.bossHp);
  assert.equal(fight.weatherCondition, "OVERCAST");
  assert.deepEqual(fight.attackerMaxRoles.filter((r: string) => r !== "ROLE_ANY"), ["ROLE_DPS"]);
  const [healer, tank] = fight.assistants;
  assert.equal(healer.attackerMaxRoles[2], "ROLE_HEALER");
  assert.equal(healer.maxMushroom, true);
  assert.equal(healer.attackers[0].friendLevel, "FRIENDSHIP_LEVEL_4");
  assert.ok(tank.attackerMaxRoles.includes("ROLE_TANK") && tank.attackerMaxRoles.includes("ROLE_DPS"));
  assert.deepEqual(tank.adventureEffects, ["DYNAMAX_CANNON"]);
  assert.equal(tank.attackers[0].maxPowerLevel, 4);
  // It has no helper bonus, so it cannot play this lobby.
  assert.equal(toFight({ ...lobby, helpers: 3 }, values), null);
});

test("the answer, a row for every trainer", () => {
  const me = { type: "COMBATANT_ATTACKER", group: 0, index: 0 };
  const friend = { type: "COMBATANT_ATTACKER", group: 1, index: 2 };
  const boss = { type: "COMBATANT_DEFENDER" };
  const answer = fromAnswer({
    winRatio: 0.5,
    numSims: 30,
    combatants: [{ combatantInfo: me, endHp: 0 }, { combatantInfo: { ...me, index: 1 }, endHp: 20 }, { combatantInfo: friend, endHp: 5 }, { combatantInfo: boss, endHp: 0 }],
    combatResult: [
      { attacker: me, defender: boss, damage: 100, currentTime: 1000 },
      { attacker: boss, defender: me, damage: 50, dodgePercent: 0.5, currentTime: 2000 },
      { attacker: friend, defender: boss, damage: 300, currentTime: 90000, phase: 1 },
      { attacker: me, defender: boss, damage: 200, currentTime: 91000, phase: 1 },
      { attacker: friend, defender: boss, damage: 400, currentTime: 3000 },
    ],
  }, 2, 1000);
  assert.deepEqual(answer.rows, [{ damage: 300, dodges: 1, faints: 1 }, { damage: 700, dodges: 0, faints: 0 }]);
  assert.deepEqual([answer.won, answer.phases, answer.timeMs, answer.battles, answer.winRatio], [true, 1, 3000, 30, 0.5]);
});
