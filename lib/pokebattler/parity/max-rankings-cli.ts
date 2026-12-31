import { Calculator } from "../../calculations";
import { PoGoAPI } from "../../PoGoAPI";
import { MAX_TIERS, toOwnName, type RankedPokemon } from "../rankings";
import { firstVisit } from "./pages";
import { maxCases, ownLists, readMaxData, readStored, record, serverList, type OwnRanked } from "./max-rankings";

firstVisit();
const [mode = "stored", filter = ""] = process.argv.slice(2);

const PAIRS = [["attackers", "ESTIMATOR"], ["tanks", "TANK"], ["chargers", "METER_CHARGE"]] as const;

function mean(values: number[]): number {
  return values.reduce((a, b) => a + b, 0) / values.length;
}
/** Rank correlation: 1 the same order, 0 no relation, -1 the reverse. Equal values share a rank. */
function rho(a: number[], b: number[]): number {
  const ranks = (v: number[]) => v.map((x) => v.filter((y) => y > x).length + (v.filter((y) => y === x).length - 1) / 2);
  const [x, y] = [ranks(a), ranks(b)];
  const [mx, my] = [mean(x), mean(y)];
  let top = 0, xx = 0, yy = 0;
  x.forEach((v, i) => {
    top += (v - mx) * (y[i] - my);
    xx += (v - mx) ** 2;
    yy += (y[i] - my) ** 2;
  });
  return xx && yy ? top / Math.sqrt(xx * yy) : NaN;
}

function report() {
  const data = readMaxData();
  const type = new Map(data.moves.map((m: any) => [m.moveId, m.type]));
  const count: Record<string, Record<string, number>> = {};
  const add = (group: string, key: string) => {
    (count[group] ??= {})[key] = (count[group][key] ?? 0) + 1;
  };
  const values: Record<string, number[]> = {};
  const measure = (key: string, value: number) => {
    if (Number.isFinite(value)) (values[key] ??= []).push(value);
  };
  const own = new Set<string>(Calculator.DynamaxPokemon);
  const pool = new Set(data.pool.map(toOwnName));

  for (const { name, input } of maxCases().filter((c) => c.name.includes(filter))) {
    const stored = readStored(name);
    if (!stored) throw new Error(`No stored answer for ${name}: npm run parity:rankings -- record ${name}`);
    const tier = MAX_TIERS[input.raidMode].replace("RAID_LEVEL_", "T").replace("_MAX", "");
    if (!stored.boss) {
      add("boss without a ranking on the server", `${name} ${tier}`);
      continue;
    }
    const boss = PoGoAPI.getPokemonPBByID(name, data.pokemon)[0];
    const hp = Calculator.getEffectiveDMAXHP(input.raidMode, name, PoGoAPI.hasDoubleWeaknesses(boss.type, boss.type2, data.types));
    if (hp !== stored.boss.hp) add("boss HP", `${name} ${tier}: ${hp} / ${stored.boss.hp}`);

    const lists = ownLists(input, data);
    for (const [list, sort] of PAIRS) {
      const theirs = serverList(stored, sort);
      if (!theirs) throw new Error(`No stored ${sort} for ${name}`);
      const byId = new Map(lists[list].map((x) => [x.pokemonId, x]));
      for (const id of theirs.map((x) => toOwnName(x.pokemonId))) if (!own.has(id)) add("only the server ranks", id);
      for (const x of lists[list].slice(0, 5)) if (!pool.has(x.pokemonId)) add(`${list}: in PokeChespin's top 5, not ranked by the server`, x.pokemonId);

      // The order, among the Pokémon that both rank.
      const mine = lists[list].filter((x) => pool.has(x.pokemonId)).map((x) => x.pokemonId);
      const ours = [...new Set(theirs.map((x) => toOwnName(x.pokemonId)))].filter((id) => own.has(id));
      measure(`${list} ${tier} same first`, +(mine[0] === ours[0]));
      measure(`${list} ${tier} same in top 5`, ours.slice(0, 5).filter((id) => mine.slice(0, 5).includes(id)).length / 5);
      measure(`${list} ${tier} same in top 10`, ours.slice(0, 10).filter((id) => mine.slice(0, 10).includes(id)).length / 10);

      const both = theirs.flatMap((x) => (byId.has(toOwnName(x.pokemonId)) ? [[byId.get(toOwnName(x.pokemonId))!, x] as [OwnRanked, RankedPokemon]] : []));
      for (const [a, b] of both) {
        add(`${list}: fast move`, a.fastMove === b.fastMove ? "same" : type.get(a.fastMove) === type.get(b.fastMove) ? "another of the same type" : "another type");
        add(`${list}: charged move`, a.chargedMove === b.chargedMove ? "same" : !a.chargedMove ? "only the server uses one" : !b.chargedMove ? "only PokeChespin uses one" : "another");
        if (/_PLUS/.test(b.chargedMove ?? "")) add(`${list}: purified-only charged move on the server`, `${b.pokemonId} ${b.chargedMove}`);
      }
      const order = both.map(([, b]) => -b.rank);
      measure(`${list} ${tier} order: PokeChespin's value`, rho(both.map(([a]) => a.value), order));
      if (list === "attackers") {
        // The same single hit, times what the server says about charging and surviving.
        measure(`${list} ${tier} order: value x server's energy per second`, rho(both.map(([a, b]) => a.value * b.maxEnergyPerSecond), order));
        measure(`${list} ${tier} order: value x energy per second x time on field`, rho(both.map(([a, b]) => a.value * b.maxEnergyPerSecond * b.staysUntilEnrage), order));
        const factor = both.map(([a, b]) => b.maxDamagePerMinute / a.value);
        const middle = [...factor].sort((x, y) => x - y)[factor.length >> 1];
        both.forEach(([, b], i) => {
          if (/CROWNED/.test(b.pokemonId)) measure(`${b.pokemonId}: server's damage per minute / own hit, against the middle of the list`, factor[i] / middle);
        });
      } else {
        measure(`${list} ${tier} like with like: ${list === "tanks" ? "hits to faint / time until it faints" : "EPT / energy per second"}`, rho(both.map(([a]) => a.value), both.map(([, b]) => (list === "tanks" ? b.firstFaintMs : b.maxEnergyPerSecond))));
        if (list === "chargers") measure(`${list} ${tier} like with like, without Max Mushroom`, rho(both.map(([a]) => a.plainEpt!), both.map(([, b]) => b.maxEnergyPerSecond)));
        measure(`${list} ${tier} share that always survives (server)`, mean(theirs.map((x) => +(x.survivesTwoLarge === 1))));
      }
    }
  }
  console.log(`Max rankings, stored answers of ${readStored(maxCases()[0].name)!.recorded}. PokeChespin / Pokebattler`);
  for (const [group, entries] of Object.entries(count)) {
    console.log(`\n## ${group}`);
    for (const [key, n] of Object.entries(entries).sort((a, b) => b[1] - a[1])) console.log(`  ${n > 1 ? `${n} x ` : ""}${key}`);
  }
  console.log("\n## averages (number of bosses)");
  for (const key of Object.keys(values).sort()) console.log(`  ${key}: ${mean(values[key]).toFixed(2)} (${values[key].length})`);
}

if (mode === "record") await record(filter);
else report();
