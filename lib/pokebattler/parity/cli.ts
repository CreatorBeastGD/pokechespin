import { compareLive, compareStored } from "./run";
import { firstStep, type Difference } from "./steps";

const [mode = "stored", filter = ""] = process.argv.slice(2);
const corpus = process.env.CORPUS ?? "raid-one-team";
const outcomes = mode === "stored" ? await compareStored(corpus) : await compareLive(corpus, filter, mode === "record");
const number = (v: number | string) => (typeof v === "number" ? +v.toFixed(2) : v);

const groups = new Map<string, { d: Difference; name: string }[]>();
for (const o of outcomes) {
  if (o.problem) console.log(`${o.name}: ${o.problem}`);
  for (const d of o.differences) groups.set(`${d.step}: ${d.what}`, [...(groups.get(`${d.step}: ${d.what}`) ?? []), { d, name: o.name }]);
}
console.log(`${outcomes.length} raids, ${outcomes.filter((o) => !o.problem && !o.differences.length).length} without a difference, ${outcomes.filter((o) => o.differences.length && firstStep(o.differences) === "result").length} only in the averages`);
for (const [key, list] of groups) {
  console.log(`\n## ${key} (${list.length})`);
  for (const { d, name } of list) console.log(`  ${name}: ${number(d.pokechespin)} / ${number(d.pokebattler)}${d.size === null ? "" : ` (${(d.size * 100).toFixed(1)} %)`}`);
}
