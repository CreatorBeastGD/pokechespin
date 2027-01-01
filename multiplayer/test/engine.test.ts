/** The rules of a Max battle, one at a time. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ownRule } from "../../lib/multiplayer/bots";
import { applyChange, changeBetween } from "../../lib/multiplayer/changes";
import { checkSetup, createBattle, followState, isOver, loadBattle, saveBattle, step, type Battle } from "../../lib/multiplayer/engine";
import { COUNTDOWN_MS, STEP_MS, type Action, type BattleEvent, type BattleSetup, type BattleState } from "../../lib/multiplayer/types";
import { Calculator } from "../../lib/calculations";
import { PoGoAPI } from "../../lib/PoGoAPI";
import { BLISSEY, CINDERACE, CRYOGONAL, data, EXCA, INTELEON, LATIOS, LOBBIES, META, RAIKOU, seat, setup, SNORLAX, TOXTRICITY } from "./battles";

/** A battle that the test steps, with everything that has happened in it. */
class Game {
  events: BattleEvent[] = [];
  constructor(public battle: Battle) {}
  static start(battle: BattleSetup) {
    const game = new Game(createBattle(battle, data));
    game.until((s) => s.stage === "fight");
    return game;
  }
  get state() { return this.battle.state; }
  step(...actions: any[]) {
    const { battle, events } = step(this.battle, actions.map((a) => ({ seat: 0, t: this.state.t, ...a })) as Action[]);
    this.battle = battle;
    this.events.push(...events);
    return events;
  }
  until(check: (s: BattleState) => unknown, actions: () => any[] = () => []) {
    for (let i = 0; i < 20_000 && !check(this.state); i++) this.step(...actions());
    assert.ok(check(this.state), "it never happens");
  }
  wait(ms: number) { for (let passed = 0; passed < ms; passed += STEP_MS) this.step(); }
  /** To a place in the battle that takes long to reach. */
  with(change: (b: { state: BattleState; hidden: Battle["hidden"] }) => void) {
    const copy = JSON.parse(saveBattle(this.battle));
    change(copy);
    this.battle = loadBattle(this.battle.setup, data, JSON.stringify(copy));
    return this;
  }
  of(kind: "hit"): Extract<BattleEvent, { kind: "hit" }>[];
  of(kind: BattleEvent["kind"]): BattleEvent[];
  of(kind: BattleEvent["kind"]) { return this.events.filter((e) => e.kind === kind); }
  why() { return this.events.flatMap((e) => (e.kind === "rejected" ? [e.why] : [])); }
}
const solo = (team = [EXCA, META, BLISSEY], change: Partial<BattleSetup> = {}, mode: readonly [string, string] = TOXTRICITY) => setup(...mode, [seat(team)], change);
const move = (id: string) => PoGoAPI.getMovePBByID(id, data.moves, true);
const bots = (battle: Battle) => battle.setup.seats.flatMap((_, i) => ownRule(battle, i) ?? []);
const playToEnd = (battle: Battle) => {
  const events: BattleEvent[] = [];
  while (!isOver(battle.state)) {
    const next = step(battle, bots(battle));
    battle = next.battle;
    events.push(...next.events);
  }
  return { battle, events };
};
const inMax = (battle: BattleSetup) => {
  const game = Game.start(battle).with(({ state }) => { state.maxMeter = 99.9; });
  game.until((s) => s.stage === "max", () => [{ do: "fast" }]);
  return game;
};

test("the countdown: nothing happens before 0", () => {
  let battle = createBattle(solo(), data);
  assert.equal(battle.state.t, -COUNTDOWN_MS);
  const first = step(battle, [{ seat: 0, t: 0, do: "fast" }]);
  assert.deepEqual(first.events, [{ t: -COUNTDOWN_MS, kind: "rejected", seat: 0, why: "phase" }]);
  for (let i = 0; i < COUNTDOWN_MS / STEP_MS; i++) battle = step(battle, [{ seat: 0, t: 0, do: "fast", hold: true }]).battle;
  assert.equal(battle.state.stage, "fight");
  assert.equal(battle.state.t, 0);
  assert.equal(battle.state.seats[0].move?.startedAt, 0, "who already holds begins at once");
});

test("a step leaves the battle it was given as it was", () => {
  const { battle } = Game.start(solo());
  const before = saveBattle(battle);
  step(battle, [{ seat: 0, t: 0, do: "fast" }]);
  assert.equal(saveBattle(battle), before);
});

test("HP, damage and Max energy are those of PoGoAPI", () => {
  const game = Game.start(solo());
  const [exca] = PoGoAPI.getPokemonPBByID("EXCADRILL", data.pokemon, true);
  assert.equal(game.state.seats[0].members[0].maxHp, Math.floor(Calculator.getEffectiveStamina(exca.stats.baseStamina, 15, 40)));
  assert.equal(game.state.boss.maxHp, 20000);
  const [boss] = PoGoAPI.getPokemonPBByID("TOXTRICITY", data.pokemon, true);
  Object.defineProperty(globalThis, "localStorage", { configurable: true, writable: true, value: { getItem: () => null } });
  const damage = PoGoAPI.getDamage(exca, boss, move("MUD_SLAP_FAST"), data.types, [40, 15, 15, 15], [40, 15, 15, 15], ["EXTREME", false, false, 0], ["EXTREME", false, false, 0], "raid-t4-dmax", 1, 1);
  game.step({ do: "fast" });
  game.until((s) => !s.seats[0].move);
  const [hit] = game.of("hit");
  assert.equal(hit.damage, damage);
  assert.equal(hit.t, move("MUD_SLAP_FAST").durationMs);
  assert.equal(game.state.boss.hp, 20000 - damage);
  assert.equal(game.state.seats[0].damage, damage);
  assert.equal(game.state.maxMeter, Calculator.getMaxEnergyGain(damage, 20000, "raid-t4-dmax"));
  assert.equal(game.state.seats[0].members[0].energy, move("MUD_SLAP_FAST").energyDelta);
});

test("the settings of a visitor do not change the battle, and stay", () => {
  const friends = { ...solo(), seats: [seat([EXCA], { friendship: 4 })] };
  const plain = createBattle(friends, data).values.team[0][0].fast.damage;
  const own = { getItem: (key: string) => ({ doubleFriendshipBonus: "true", maxOrbBoost: "x2" })[key] ?? null };
  Object.defineProperty(globalThis, "localStorage", { configurable: true, writable: true, value: own });
  const battle = createBattle(friends, data);
  assert.equal(battle.values.team[0][0].fast.damage, plain);
  assert.equal(battle.values.orb, 10);
  assert.equal(globalThis.localStorage, own as any);
});

test("weather, friendship, mushroom, helpers and adventure effects count", () => {
  const fast = (change: object, whole: Partial<BattleSetup> = {}) => createBattle(setup(...TOXTRICITY, [seat([EXCA], change)], whole), data).values.team[0][0];
  const plain = fast({});
  assert.ok(fast({}, { weather: "SUNNY" }).charged.damage > plain.charged.damage);
  assert.ok(fast({ friendship: 4 }).charged.damage > plain.charged.damage);
  assert.equal(fast({ mushroom: true }).charged.damage, 2 * plain.charged.damage);
  assert.ok(fast({}, { helpers: 15 }).charged.damage > plain.charged.damage);
  assert.ok(fast({ adventureEffect: "blade" }).charged.damage > plain.charged.damage);
  assert.ok(fast({ adventureEffect: "bash" }).fromBoss.single[0] < plain.fromBoss.single[0]);
  const cannon = fast({ adventureEffect: "cannon" });
  assert.ok(cannon.maxAttack.damage > plain.maxAttack.damage);
  assert.deepEqual([plain.guard, cannon.guard], [0, 20], "the cannon unlocks Max Guard");
});

test("holding attacks without a pause, letting go stops", () => {
  const game = Game.start(solo());
  game.step({ do: "fast", hold: true });
  const { durationMs } = move("MUD_SLAP_FAST");
  game.until((s) => s.t >= 5 * durationMs);
  assert.deepEqual(game.of("hit").map((h) => h.t), [1, 2, 3, 4, 5].map((n) => n * durationMs));
  game.step({ do: "fast", hold: false });
  game.until((s) => !s.seats[0].move);
  const hits = game.of("hit").length;
  for (let i = 0; i < 20; i++) game.step();
  assert.equal(game.of("hit").filter((h) => h.from === 0).length, hits);
});

test("a tap during a move is kept until the move ends; the later one counts, but fast does not push others away", () => {
  const game = Game.start(solo());
  game.step({ do: "fast" });
  game.step({ do: "swap", to: 1 }, { do: "dodge" }, { do: "fast" });
  assert.deepEqual(game.why(), ["busy"]);
  game.until((s) => !s.seats[0].move);
  assert.deepEqual(game.of("dodge").map((e) => e.t), [move("MUD_SLAP_FAST").durationMs]);
  assert.equal(game.state.seats[0].active, 0);
});

test("what cannot be done is answered, and changes nothing", () => {
  const game = Game.start(solo([EXCA, META]));
  const before = JSON.stringify(game.state.seats);
  game.step({ do: "charged" }, { do: "charged2" }, { do: "orb" }, { do: "swap", to: 0 }, { do: "swap", to: 2 }, { do: "swap", to: "1" }, { do: "maxAttack", phase: 1, turn: 1 }, { do: "maxSwap", phase: 0, to: 1 }, { do: "win" });
  assert.deepEqual(game.why(), ["energy", "no such attack", "no orb", "already fighting", "no such Pokémon", "no such Pokémon", "phase", "phase", "unknown"]);
  assert.equal(JSON.stringify(game.state.seats), before);
  for (const wrong of [null, 7, {}, { seat: 1, do: "fast" }, { seat: -1, do: "fast" }, { seat: "0", do: "fast" }]) step(game.battle, [wrong as any]);
});

test("a charged attack costs its energy", () => {
  const game = Game.start(solo()).with(({ state }) => { state.seats[0].members[0].energy = 60; });
  game.step({ do: "charged" });
  assert.equal(game.state.seats[0].members[0].energy, 60 + move("DRILL_RUN").energyDelta);
  game.until((s) => !s.seats[0].move);
  assert.equal(game.of("hit")[0].move, "DRILL_RUN");
});

test("a swap and a dodge take a turn each", () => {
  const game = Game.start(solo());
  game.step({ do: "swap", to: 1 });
  assert.equal(game.state.seats[0].active, 1);
  game.until((s) => !s.seats[0].move);
  assert.equal(game.state.t, 500);
  game.step({ do: "dodge" });
  game.until((s) => !s.seats[0].move);
  assert.equal(game.state.t, 1000);
});

test("an attack of the boss is seen only when it is announced, and hits when PoGoAPI says", () => {
  const game = Game.start(solo());
  const [all, single] = PoGoAPI.getDynamaxRaidDelays("raid-t4-dmax");
  const seen: [number, NonNullable<BattleState["boss"]["next"]>][] = [];
  game.until(() => seen.length === 6, () => {
    const { next } = game.state.boss;
    if (next && next !== seen.at(-1)?.[1] && next.announcedAt !== seen.at(-1)?.[1].announcedAt) seen.push([game.state.t, next]);
    return [];
  });
  let from = 0;
  for (const [t, next] of seen) {
    const attack = move(next.target === null ? "POWER_UP_PUNCH" : "WILD_CHARGE");
    assert.equal(next.id, attack.moveId);
    const casts = from + (next.target === null ? all : single);
    assert.equal(next.announcedAt, casts - PoGoAPI.getDynamaxDodgeWindow("raid-t4-dmax"));
    assert.equal(next.castsAt, casts);
    assert.equal(next.dodgeUntil, next.hitsAt, "a dodge counts until the hit");
    assert.ok(next.dodgeUntil - next.announcedAt >= 3500, "there is time to see it and to dodge");
    assert.equal(next.hitsAt, casts + attack.durationMs);
    assert.ok(t - next.announcedAt < STEP_MS);
    from = next.hitsAt;
  }
  assert.ok(seen.some(([, n]) => n.target === null) && seen.some(([, n]) => n.target === 0), "both kinds come");
});

/** To the moment when the boss has announced such an attack. */
const announced = (battle: BattleSetup, target: number | null, seed = 1): Game => {
  const game = Game.start({ ...battle, seed });
  game.until((s) => s.boss.next);
  return game.state.boss.next!.target === target ? game : announced(battle, target, seed + 1);
};

test("dodging an attack on one player halves it", () => {
  const takes = (dodgeAt: "start" | "end" | "late" | null) => {
    const game = announced(solo([META]), 0);
    const { next } = game.state.boss;
    if (dodgeAt === "end") game.until((s) => s.t + STEP_MS >= next!.dodgeUntil);
    if (dodgeAt === "late") game.until((s) => s.t >= next!.dodgeUntil);
    if (dodgeAt) game.step({ do: "dodge" });
    game.until((s) => !s.boss.next);
    const [hit] = game.of("hit");
    return { damage: hit.damage, dodged: hit.dodged, dodges: game.state.seats[0].dodges, energy: game.state.seats[0].members[0].energy };
  };
  const full = takes(null);
  for (const when of ["start", "end"] as const) {
    const less = takes(when);
    assert.ok(Math.abs(less.damage - full.damage / 2) <= 1, `${less.damage} is half of ${full.damage}`);
    assert.deepEqual([less.dodged, less.dodges], [true, 1]);
  }
  assert.deepEqual(takes("late"), full);
  assert.equal(full.energy, Math.ceil(full.damage / 2), "being hit gives energy");
});

test("a spread attack hits everybody, and cannot be dodged", () => {
  const four = setup(...TOXTRICITY, Array.from({ length: 4 }, () => seat([META])));
  const game = announced(four, null);
  game.step({ do: "dodge" });
  game.until((s) => !s.boss.next);
  const hits = game.of("hit");
  assert.deepEqual(hits.map((h) => h.to), [0, 1, 2, 3]);
  assert.equal(new Set(hits.map((h) => h.damage)).size, 1);
});

test("the boss aims at those with a shield", () => {
  const four = setup(...TOXTRICITY, Array.from({ length: 4 }, () => seat([META])));
  const targets = new Set<number | null>(), shielded = new Set<number | null>();
  for (let seed = 1; seed <= 60; seed++) {
    for (const [found, shield] of [[targets, 0], [shielded, 60]] as const) {
      const game = Game.start({ ...four, seed }).with(({ state }) => { state.seats[2].members[0].shield = shield; });
      game.until((s) => s.boss.next);
      if (game.state.boss.next!.target !== null) found.add(game.state.boss.next!.target);
    }
  }
  assert.deepEqual([...targets].sort(), [0, 1, 2, 3]);
  assert.deepEqual([...shielded], [2]);
});

test("a shield takes the damage first", () => {
  const game = announced(solo([META]), null).with(({ state }) => { state.seats[0].members[0].shield = 5; });
  const [damage] = game.battle.values.team[0][0].fromBoss.everybody;
  const { maxHp } = game.state.seats[0].members[0];
  game.until((s) => !s.boss.next);
  assert.equal(game.state.seats[0].members[0].hp, maxHp - Math.max(0, damage - 5));
  assert.equal(game.state.seats[0].members[0].shield, Math.max(0, 5 - damage));
});

test("who faints is replaced, taps are forgotten; when all have fainted the battle is lost", () => {
  const game = announced(solo([EXCA, META]), null).with(({ state }) => { state.seats[0].members[0].hp = 1; });
  game.until((s) => s.boss.next!.hitsAt - s.t <= STEP_MS * 2);
  game.step({ do: "fast" });
  game.step({ do: "swap", to: 1 });
  game.until((s) => s.seats[0].faints === 1);
  const own = game.state.seats[0];
  assert.deepEqual([own.active, own.members[0].fainted, own.members[0].energy, own.move?.kind], [1, true, 0, "swap"]);
  game.until((s) => !s.seats[0].move);
  game.step({ do: "swap", to: 0 });
  assert.deepEqual(game.why(), ["fainted"]);
  game.with(({ state }) => { state.seats[0].members[1].hp = 1; });
  game.until((s) => s.stage === "lost");
  assert.equal(game.events.at(-1)!.kind, "lost");
  assert.deepEqual(game.step({ do: "fast" }), [], "nothing happens after the end");
});

test("orbs: every 15 seconds for 10 seconds, taken with a dodge", () => {
  const game = Game.start(solo([BLISSEY]));
  game.until((s) => s.seats[0].hasOrb);
  assert.equal(game.state.t, 15000);
  const waiting = new Game(game.battle);
  waiting.until((s) => !s.seats[0].hasOrb);
  assert.equal(waiting.state.t, 25000);
  const before = game.state.maxMeter;
  game.step({ do: "orb" });
  assert.equal(game.state.maxMeter, before + 10);
  assert.equal(game.of("dodge").length, 1);
  assert.equal(game.of("orb").length, 1);
  waiting.until((s) => s.seats[0].hasOrb);
  waiting.step({ do: "dodge" });
  assert.equal(waiting.of("orb").length, 1, "a dodge takes it too");
});

test("the Max phase: 8 seconds to swap, then three turns of 3 seconds, while the clock stands still", () => {
  const four = setup(...RAIKOU, [seat([EXCA, META, BLISSEY]), seat([META]), seat([BLISSEY]), seat([EXCA])]);
  const game = inMax(four).with(({ state }) => { state.seats.forEach((s) => s.members.forEach((m) => { m.hp = 50; })); });
  const { t, maxPhase } = game.state;
  const part = () => [game.state.maxTurn, game.state.maxLeft];
  assert.deepEqual([maxPhase, ...part(), game.state.maxMeter, game.state.boss.next], [1, 0, 8000, 0, null]);
  assert.ok(game.state.seats.every((s) => s.move === null));

  game.step({ do: "maxSwap", phase: 1, to: 2 }, { do: "maxAttack", phase: 1, turn: 1 });
  assert.deepEqual(game.why(), ["turn"], "no Max move during the entrance");
  assert.deepEqual([game.state.seats[0].active, ...part()], [2, 0, 7500]);
  game.wait(7000);
  game.step({ do: "maxSwap", phase: 1, to: 1 });
  assert.deepEqual([game.state.seats[0].active, ...part()], [1, 1, 3000], "a swap until the last moment");

  game.step({ do: "fast" }, { do: "maxGuard", phase: 2, turn: 1 }, { do: "maxGuard", phase: 1, turn: 2 }, { do: "maxSpirit", phase: 1, turn: 1 }, { do: "maxSwap", phase: 1, to: 0 });
  assert.deepEqual(game.why().slice(1), ["phase", "phase", "turn", "locked", "no swap now"]);
  const all = (doing: string, turn: number, from = 0) => [0, 1, 2, 3].slice(from).map((seat) => ({ seat, phase: 1, turn, do: doing }));
  game.step({ do: "maxGuard", phase: 1, turn: 1 }, { do: "maxAttack", phase: 1, turn: 1 }, ...all("maxAttack", 1, 1));
  assert.equal(game.why().at(-1), "turn", "the first choice counts");
  assert.deepEqual([...part(), game.state.seats.map((s) => s.chosen)], [1, 2000, [1, 1, 1, 1]], "the turn lasts on when all have chosen");
  game.wait(1500);
  assert.equal(game.of("hit").filter((h) => h.move.startsWith("MAX_")).length, 0);
  game.step();
  assert.deepEqual(part(), [2, 3000]);
  assert.equal(game.state.seats[0].members[1].shield, 60);
  assert.equal(game.of("hit").filter((h) => h.move.startsWith("MAX_")).length, 3);

  const hp = game.state.seats.map((s) => s.members[s.active].hp);
  game.step({ do: "maxGuard", phase: 1, turn: 2 }, { seat: 2, do: "maxSpirit", phase: 1, turn: 2 });
  game.wait(2500);
  const { spirit } = game.battle.values.team[2][0];
  assert.deepEqual(game.state.seats.map((s) => s.members[s.active].hp), hp.map((h, i) => Math.min(h + spirit, game.state.seats[i].members[game.state.seats[i].active].maxHp)));
  assert.equal(game.of("hit").filter((h) => h.move.startsWith("MAX_")).length, 5, "who does not choose uses Max attack");
  assert.equal(game.state.t, t);
  game.step({ do: "maxGuard", phase: 1, turn: 3 });
  game.wait(2500);
  assert.deepEqual([game.state.stage, ...part(), game.state.t, game.state.seats.map((s) => s.chosen)], ["fight", 0, 0, t, [0, 0, 0, 0]]);
  assert.equal(game.state.seats[0].members[1].shield, 180);
  game.until((s) => s.boss.next);
  assert.ok(game.state.boss.next!.hitsAt > t + 6500, "the boss starts anew");
});

test("an orb that fills the Max meter leaves the whole entrance", () => {
  const game = Game.start(solo()).with(({ state }) => { state.maxMeter = 95; state.seats[0].hasOrb = true; });
  game.step({ do: "orb" });
  assert.deepEqual([game.state.stage, game.state.maxTurn, game.state.maxLeft], ["max", 0, 8000]);
});

test("a shield has a limit, Zamazenta brings one", () => {
  const zama = "ZAMAZENTA_CROWNED_SHIELD_FORM METAL_CLAW_FAST CLOSE_COMBAT 1/3/0";
  const { guard, maxShield, startShield } = createBattle(solo([zama]), data).values.team[0][0];
  assert.deepEqual([guard, maxShield, startShield], [60, 240, 60]);
  const game = inMax(solo([META])).with(({ state }) => { state.seats[0].members[0].shield = 150; });
  game.wait(8000);
  game.step({ do: "maxGuard", phase: 1, turn: 1 });
  game.wait(2500);
  assert.equal(game.state.seats[0].members[0].shield, 180);
});

test("who has no Pokémon left cheers", () => {
  const two = setup(...TOXTRICITY, [seat([META]), seat([META])]);
  const game = inMax(two).with(({ state }) => { Object.assign(state.seats[1].members[0], { hp: 0, fainted: true }); });
  game.wait(8000);
  game.step({ seat: 1, do: "maxAttack", phase: 1, turn: 1 });
  assert.deepEqual(game.why(), ["fainted"]);
  game.wait(8500);
  assert.deepEqual([game.state.stage, game.state.maxMeter], ["fight", 25]);
});

test("the boss gets desperate, then stronger, then the time is over", () => {
  for (const [mode, enraged, desperate, limit] of [[CRYOGONAL, 270, 300, 480], [RAIKOU, 270, 300, 400], [INTELEON, 190, 220, 600]] as const) {
    const game = Game.start(solo([BLISSEY], {}, mode)).with(({ state, hidden }) => { state.t = 180_000; hidden.plan = null; });
    game.until((s) => isOver(s));
    assert.deepEqual(game.events.filter((e) => e.kind !== "hit").map((e) => [e.kind, e.t / 1000]), [["enraged", enraged], ["desperate", desperate], ["lost", limit]]);
  }
  const game = announced(solo([META]), null).with(({ state }) => { state.boss.desperate = true; });
  game.until((s) => !s.boss.next);
  assert.equal(game.of("hit")[0].damage, Math.min(game.battle.values.team[0][0].fromBoss.everybody[1]));
  assert.ok(game.battle.values.team[0][0].fromBoss.everybody[1] > 5 * game.battle.values.team[0][0].fromBoss.everybody[0]);
});

test("the last HP of the boss win the battle", () => {
  const game = Game.start(solo()).with(({ state }) => { state.boss.hp = 1; });
  game.step({ do: "fast" });
  game.until((s) => isOver(s));
  assert.deepEqual([game.state.stage, game.state.boss.hp, game.events.at(-1)!.kind], ["won", 0, "won"]);
  const max = inMax(solo()).with(({ state }) => { state.boss.hp = 1; });
  max.wait(11_000);
  assert.deepEqual([max.state.stage, max.state.maxTurn, max.state.maxLeft], ["won", 0, 0]);
});

test("same setup, seed and actions: same battle. Another seed: another one", () => {
  const play = (seed: number) => {
    const { battle, events } = playToEnd(createBattle({ ...LOBBIES["Raikou, 4 players with roles"], seed }, data));
    return JSON.stringify([battle.state, events]);
  };
  assert.equal(play(5), play(5));
  assert.notEqual(play(5), play(6));
});

test("what players do does not change what the boss takes next", () => {
  const attacks = (actions: () => any[]) => {
    const game = Game.start(solo([BLISSEY], { seed: 9 }, LATIOS));
    const seen: string[] = [];
    let last = -1;
    game.until(() => seen.length === 8, () => {
      const { next } = game.state.boss;
      if (next && next.announcedAt !== last) { last = next.announcedAt; seen.push(next.id); }
      game.with(({ state }) => { state.maxMeter = 0; state.seats[0].members[0].hp = 5000; });
      return actions();
    });
    return seen;
  };
  assert.deepEqual(attacks(() => []), attacks(() => [{ do: "dodge" }]));
});

test("everything happens on a turn of half a second", () => {
  for (const [name, lobby] of Object.entries(LOBBIES)) {
    const { battle, events } = playToEnd(createBattle({ ...lobby, seed: 7 }, data));
    assert.deepEqual(events.filter((e) => e.t % STEP_MS), [], name);
    assert.equal(battle.state.t % STEP_MS, 0, name);
  }
});

test("a saved battle goes on the same way", () => {
  const first = createBattle({ ...LOBBIES["Gigantamax Inteleon, 4 players"], seed: 3 }, data);
  let battle = first;
  for (let i = 0; i < 180; i++) battle = step(battle, bots(battle)).battle;
  const loaded = loadBattle(first.setup, data, saveBattle(battle));
  assert.equal(JSON.stringify(playToEnd(loaded)), JSON.stringify(playToEnd(battle)));
});

test("changes put together give the state", () => {
  let battle = createBattle({ ...LOBBIES["Latios, 4 attackers"], seed: 4 }, data);
  let seen = battle.state;
  while (!isOver(battle.state)) {
    const before = battle.state;
    battle = step(battle, bots(battle)).battle;
    seen = applyChange(seen, JSON.parse(JSON.stringify(changeBetween(before, battle.state) ?? {})));
  }
  assert.deepEqual(seen, battle.state);
});

test("the browser's copy shows a tap at once, and does not know more than it was told", () => {
  const shown = { ...solo(), seed: 0 };
  const room = Game.start(solo([EXCA, META, BLISSEY], { seed: 77 }));
  let own = followState(createBattle(shown, data), room.state);
  own = step(own, [{ seat: 0, t: 0, do: "fast" }]).battle;
  assert.equal(own.state.seats[0].move?.kind, "fast");
  room.step({ do: "fast" });
  assert.deepEqual(own.state, room.state);
  for (let i = 0; i < 300; i++) own = step(own, []).battle;
  assert.equal(own.state.boss.next, null);
  assert.equal(own.state.seats[0].hasOrb, false);
  room.until((s) => s.boss.next);
  own = followState(own, room.state);
  room.until((s) => !s.boss.next);
  while (own.state.t < room.state.t) own = step(own, []).battle;
  assert.deepEqual(own.state.seats, room.state.seats);
});

test("the browser's copy follows whole battles: it agrees with the room in all that it can know", () => {
  const seenKinds = new Set<string>();
  let compared = 0, steps = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const battle = { ...LOBBIES[seed % 2 ? "Raikou, 4 players with roles" : "Gigantamax Inteleon, 4 players"], seed };
    let room = createBattle(battle, data);
    let copy = createBattle({ ...battle, seed: 0 }, data);
    // Seat 0 is a person who holds and taps, also during moves; the others are bots.
    const taps = ["dodge", "charged", "fast", "swap", "orb"] as const;
    let tapped = seed;
    while (!isOver(room.state)) {
      copy = followState(copy, room.state);
      const { t, stage } = room.state;
      const person = () => {
        if (stage !== "fight") return ownRule(room, 0);
        tapped = (tapped * 48271) % 2147483647;
        if (tapped % 5 || t === 0) return { seat: 0, t, do: "fast", hold: tapped % 7 !== 0 };
        return { seat: 0, t, do: taps[tapped % taps.length], to: tapped % 3 };
      };
      const actions = [person(), ...[1, 2, 3].map((seat) => ownRule(room, seat))].filter((a) => a !== null) as Action[];
      for (const { move: now } of room.state.seats) if (now) seenKinds.add(now.kind);
      const next = step(room, actions);
      const own = step(copy, actions).battle;

      // Further ahead without news from the room: it must not fall over.
      let ahead = own;
      for (let i = 0; i < 15; i++) ahead = step(ahead, []).battle;

      for (const e of next.events) seenKinds.add(e.kind);
      // Hidden from the copy, and in the next state from the room: a new orb, a new attack, the start of a Max phase.
      const orbs = (state: BattleState) => Math.floor(state.t / 5000);
      const announcement = next.state.boss.next !== null && next.state.boss.next.announcedAt !== room.state.boss.next?.announcedAt;
      if (next.state.stage === stage && stage === "fight" && !announcement && orbs(room.state) === orbs(next.state)) {
        assert.deepEqual(own.state, next.state, `seed ${seed}, ${t} ms`);
        compared++;
      }
      room = next.battle;
      copy = own;
      // In a Max phase the page shows what the room says, without a forecast.
      if (stage === "fight") steps++;
    }
    assert.deepEqual(followState(copy, room.state).state, room.state);
  }
  // In a turn of half a second something hidden comes more often than in a tenth.
  assert.ok(compared > 0.75 * steps, `${compared} of ${steps} steps`);
  for (const kind of ["fast", "charged", "dodge", "swap", "orb", "phase", "faint", "shield", "heal"]) assert.ok(seenKinds.has(kind), kind);
});

test("a setup that cannot be played says why", () => {
  const wrong = (change: any, why: RegExp) => assert.throws(() => checkSetup({ ...solo(), ...change }, data), why);
  wrong({ kind: "raid" }, /Only Max battles/);
  wrong({ raidMode: "raid-custom-dmax" }, /cannot be played/);
  wrong({ weather: "toString" }, /weather/);
  wrong({ seed: -1 }, /seed/);
  wrong({ helpers: 16 }, /helpers/);
  wrong({ boss: { pokemonId: "NOBODY", fastMove: "", chargedMove: "" } }, /Unknown Pokémon/);
  wrong({ boss: { pokemonId: "RAIKOU", fastMove: "MUD_SLAP_FAST", chargedMove: "WILD_CHARGE" } }, /Not a charged attack/);
  wrong({ seats: Array(5).fill(seat([EXCA])) }, /seats/);
  wrong({ seats: [seat([])] }, /1 to 3/);
  wrong({ seats: [seat([EXCA, EXCA, EXCA, EXCA])] }, /1 to 3/);
  wrong({ seats: [seat([EXCA.replace("DRILL_RUN", "toString")])] }, /Not a charged/);
  wrong({ seats: [seat([`${EXCA} 8005`])] }, /level/);
  wrong({ seats: [seat([EXCA.replace("3/0/0", "9/0/0")])] }, /Max moves/);
  wrong({ seats: [seat([EXCA], { friendship: 99 })] }, /friendship/);
  const odd = seat([EXCA]);
  odd.team[0].stats[1] = 1000;
  wrong({ seats: [odd] }, /IVs/);
});
