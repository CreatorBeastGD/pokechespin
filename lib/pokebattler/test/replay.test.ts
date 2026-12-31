import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";
import { fullHp } from "../page";
import { readData } from "../parity/max-run";
import { readAnswer } from "../parity/store";
import { buildReplay, type LogRow, type PlayedBattle, type Replay } from "../replay";

// In a Max battle the page gives the HP of everybody's Pokémon: the answer only has the first trainer's.
const species = new Map<string, any>(readData().pokemon.map((p: any) => [p.pokemonId, p]));
const hpOf = (request: any): number[][] =>
  [request, ...(request.assistants ?? [])].map(({ attackers }) =>
    fullHp(attackers.map((a: any) => species.get(a.pokemonId)), attackers.map((a: any) => [a.level, a.individualAttack, a.individualDefense, a.individualStamina])));

const FOLDERS = ["max-battles", "raid-several-teams", "raid-solo-multisim"];
const recorded = (folder: string): { name: string; battle: PlayedBattle }[] =>
  readdirSync(new URL(`../parity/answers/${folder}/`, import.meta.url)).map((file) => {
    const name = file.replace(".json.gz", "");
    const stored = readAnswer(folder, name);
    assert.ok(stored);
    const hp = folder === "max-battles" ? hpOf(stored.request) : undefined;
    return { name, battle: { request: stored.request, result: stored.answer as PlayedBattle["result"], hp } };
  });
const fromBoss = (row: LogRow) => row.attacker?.type === "COMBATANT_DEFENDER";
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
/** Every moment at which something changes, and one between it and the next. */
const moments = (replay: Replay) =>
  [...new Set([...replay.attacks.flat(), ...replay.bossAttacks].flatMap((a) => [a.start, a.at, a.end]).concat(replay.events.map((e) => e.at), replay.duration))]
    .flatMap((t) => [t, t + 60]).sort((a, b) => a - b);

for (const folder of FOLDERS) {
  test(`every recorded battle of ${folder} can be shown`, () => {
    const battles = recorded(folder);
    assert.ok(battles.length > 0);
    for (const { name, battle } of battles) {
      const replay = buildReplay(battle);
      const log = battle.result.combatResult ?? [];
      const end = replay.at(replay.duration);
      if (folder === "max-battles") assert.ok(replay.trainers.flat().every((p) => p.hp !== null), `${name}: HP of every Pokémon`);

      const dealt = sum(log.filter((r) => !fromBoss(r)).map((r) => r.damage ?? 0));
      assert.equal(sum(replay.attacks.flat().map((a) => a.damage)), dealt, `${name}: damage of all attacks`);
      assert.equal(sum(end.trainers.map((t) => t.damage)), dealt, `${name}: damage of all trainers`);
      const left = Math.max(0, Math.min(...(battle.result.combatants ?? []).filter((c) => c.combatantInfo?.type === "COMBATANT_DEFENDER").map((c) => c.endHp ?? 0)));
      assert.equal(end.boss.hp, left, `${name}: HP of the boss at the end`);
      assert.equal(replay.ending === "won", left === 0, `${name}: won or not`);

      // Nobody acts who is not on the field.
      replay.attacks.forEach((attacks, trainer) => {
        for (const attack of attacks) {
          for (const time of [attack.start, attack.at - 1]) {
            const now = replay.at(time).trainers[trainer];
            assert.equal(now.status, "fighting", `${name}: trainer ${trainer} at ${time} with ${attack.move}`);
            assert.equal(now.slot, attack.slot, `${name}: trainer ${trainer} at ${time} with ${attack.move}`);
            assert.equal(now.fainted[now.slot], false, `${name}: trainer ${trainer} at ${time} with ${attack.move}`);
          }
        }
      });

      let before = replay.at(0);
      for (const time of moments(replay)) {
        const now = replay.at(time);
        assert.ok(now.boss.hp >= 0 && now.boss.hp <= before.boss.hp, `${name}: HP of the boss at ${time}`);
        assert.ok(now.remaining >= 0 && now.remaining <= before.remaining, `${name}: timer at ${time}`);
        assert.ok(now.meter >= 0 && now.meter <= 100, `${name}: Max Meter at ${time}`);
        now.trainers.forEach((t, i) => {
          assert.ok(t.shield >= 0 && t.energy >= 0 && t.energy <= 100, `${name}: trainer ${i} at ${time}`);
          t.hp.forEach((hp, slot) => {
            const full = replay.trainers[i][slot].hp;
            if (hp === null || full === null) return;
            assert.ok(hp >= 0 && hp <= full, `${name}: trainer ${i}, place ${slot}, at ${time}: ${hp} of ${full} HP`);
            assert.equal(hp === 0, t.fainted[slot], `${name}: trainer ${i}, place ${slot}, at ${time}: ${hp} HP`);
          });
        });
        before = now;
      }
    }
  });
}

test("a Pokémon has no HP left exactly when the log says that it fainted", () => {
  for (const folder of FOLDERS) {
    for (const { name, battle } of recorded(folder)) {
      const replay = buildReplay(battle);
      for (const faint of replay.events.filter((e) => e.kind === "faint")) {
        const { trainer = 0, slot = 0, at } = faint;
        const hp = replay.at(at - 1).trainers[trainer].hp[slot];
        if (hp === null) continue;
        const hits = replay.bossAttacks.filter((a) => a.at === at).flatMap((a) => a.hits).filter((h) => h.trainer === trainer);
        // One HP is what is left when more was lost than there was: then a hit is missing in this list.
        assert.ok(sum(hits.map((h) => h.damage)) >= hp || hp === 1, `${name}: trainer ${trainer} at ${at}: ${hp} HP`);
      }
    }
  }
});

const boss = { type: "COMBATANT_DEFENDER", index: 0 };
const ally = (group = 0, index = 0) => ({ type: "COMBATANT_ATTACKER", group, index });
const body = (index: number, maxHp: number) => ({ combatantInfo: ally(0, index), maxHp });
const pokemon = (pokemonId: string) => ({ pokemonId, move1: "BITE_FAST", move2: "CRUNCH" });

test("a raid: a faint, the next Pokémon, a relobby and a charged attack", () => {
  const replay = buildReplay({
    request: { attackers: [pokemon("A"), pokemon("B")], defenders: [{ pokemonId: "BOSS", boss: "RAID_LEVEL_5" }] },
    places: [1, 0],
    result: {
      combatants: [body(0, 100), { combatantInfo: boss, maxHp: 1000, endHp: 940 }, body(1, 50)],
      combatResult: [
        { attacker: ally(), defender: boss, attackMove: "BITE_FAST", currentTime: 500, combatTime: 500, damageTime: 500, damage: 10, energy: 60 },
        { attacker: ally(), defender: boss, attackMove: "CRUNCH", currentTime: 2500, combatTime: 3000, damageTime: 2000, damage: 50, energy: 10 },
        { attacker: boss, defender: ally(), attackMove: "TACKLE", currentTime: 3000, combatTime: 2000, damageTime: 1000, damage: 120 },
        { attacker: ally(), defender: boss, attackMove: "REVIVE", currentTime: 3000, combatTime: 1000 },
        { attacker: boss, defender: ally(0, 1), attackMove: "TACKLE", currentTime: 3500, combatTime: 500, damageTime: 500, damage: 30 },
        { attacker: boss, defender: ally(0, 1), attackMove: "TACKLE", currentTime: 6000, combatTime: 2000, damageTime: 1000, damage: 50 },
        { attacker: ally(0, 1), defender: boss, attackMove: "REVIVE", currentTime: 6000, combatTime: 1000 },
        { attacker: ally(0, 1), defender: boss, attackMove: "REJOIN", currentTime: 7000, combatTime: 8000 },
        { attacker: ally(), defender: boss, attackMove: "BITE_FAST", currentTime: 15500, combatTime: 500, damageTime: 500, energy: 5 },
      ],
    },
  });
  const me = (time: number) => replay.at(time).trainers[0];
  assert.deepEqual(replay.trainers[0].map((p) => p.pokemonId), ["B", "A"]);
  assert.equal(me(499).slot, 1);
  assert.equal(me(400).energy, 0);
  assert.equal(me(500).energy, 10, "the charged attack costs its energy when it begins");
  assert.equal(me(1000).attack?.move, "CRUNCH");
  assert.equal(replay.at(2499).boss.hp, 990);
  assert.equal(replay.at(2500).boss.hp, 940);
  assert.deepEqual([me(3500).status, me(3500).slot, me(3500).backAt], ["fainted", 1, 4000]);
  assert.deepEqual([me(4000).status, me(4000).slot, me(4000).hp[0]], ["fighting", 0, 50], "a hit before it was in costs nothing");
  assert.deepEqual([me(8000).status, me(8000).backAt], ["relobby", 15000]);
  assert.deepEqual([me(15000).status, me(15000).slot, me(15000).hp], ["fighting", 1, [50, 100]]);
  assert.equal(replay.ending, "time");
  assert.equal(replay.duration, 300_000);
});

test("a Max battle: the clock stands still in a Max phase, with shields, heals and a swap back", () => {
  const member = (id: string) => ({ attackers: [pokemon(id), { ...pokemon("TANK"), maxShieldLevel: 3 }] });
  const phase = (row: LogRow): LogRow => ({ ...row, phase: 1 });
  const replay = buildReplay({
    request: { ...member("A"), assistants: [member("B")], defenders: [{ pokemonId: "BOSS", boss: "RAID_LEVEL_5_MAX", move1: "SPREAD", move2: "TARGET" }] },
    hp: [[100, 200], [150, 200]],
    result: {
      combatants: [{ combatantInfo: boss, maxHp: 1000 }],
      combatResult: [
        { attacker: boss, defender: ally(0), attackMove: "SPREAD", currentTime: 4000, combatTime: 3000, damageTime: 3000, damage: 40 },
        { attacker: boss, defender: ally(1), attackMove: "SPREAD", currentTime: 4000, combatTime: 3000, damageTime: 3000, damage: 40 },
        { attacker: ally(0), defender: boss, attackMove: "BITE_FAST", currentTime: 4500, combatTime: 500, damageTime: 500, damage: 10, energy: 8, dynamaxEnergy: 100 },
        phase({ attacker: ally(0, 1), defender: boss, attackMove: "PARTY_SWAP", currentTime: 5000 }),
        phase({ attacker: ally(0, 1), defender: ally(0, 1), attackMove: "MAX_SHIELD3", currentTime: 13500, combatTime: 4000, shield: 60 }),
        phase({ attacker: ally(1), defender: ally(0, 1), attackMove: "MAX_HEAL3", currentTime: 13500, combatTime: 4000 }),
        phase({ attacker: ally(1), defender: ally(1), attackMove: "MAX_HEAL3", currentTime: 13500, combatTime: 4000, heal: 24 }),
        phase({ attacker: ally(0, 1), defender: boss, attackMove: "DYNAMAX_END", currentTime: 22250 }),
        { attacker: boss, defender: ally(0, 1), attackMove: "TARGET", currentTime: 8000, combatTime: 3000, damageTime: 3000, damage: 70, dodgePercent: 0.5 },
        { attacker: ally(1), defender: boss, attackMove: "BITE_FAST", currentTime: 8500, combatTime: 500, damageTime: 500, damage: 990, dynamaxEnergy: 3 },
        { attacker: boss, defender: ally(0), attackMove: "REVIVE", currentTime: 8500 },
      ],
    },
  });
  assert.deepEqual(replay.phases, [{ number: 1, start: 5000, end: 27250 }]);
  assert.equal(replay.at(5000).remaining, 395_000);
  assert.equal(replay.at(27250).remaining, 395_000);
  assert.equal(replay.at(28250).remaining, 394_000);
  assert.deepEqual([replay.at(4500).meter, replay.at(20000).meter, replay.at(27250).meter], [100, 100, 0]);
  assert.equal(replay.at(6000).trainers[0].slot, 1);
  assert.equal(replay.at(18500).trainers[0].shield, 60);
  assert.deepEqual([replay.at(18499).trainers[1].hp[0], replay.at(18500).trainers[1].hp[0]], [110, 134]);
  assert.deepEqual(replay.attacks[1][0].heals, [{ trainer: 0, hp: 0 }, { trainer: 1, hp: 24 }]);
  assert.deepEqual(replay.bossAttacks.map((a) => a.target), ["all", "one"]);
  assert.deepEqual(replay.bossAttacks[1].hits, [{ trainer: 0, slot: 1, damage: 10, dodged: true, absorbed: 60 }]);
  assert.deepEqual([replay.at(30250).trainers[0].shield, replay.at(30250).trainers[0].hp[1]], [0, 190]);
  assert.equal(replay.at(30000).trainers[0].dodging, true);
  assert.equal(replay.ending, "won");
});

test("an answer without a battle log is refused", () => {
  assert.throws(() => buildReplay({ request: { attackers: [pokemon("A")], defenders: [pokemon("BOSS")] }, result: {} }), /no battle log/);
});
