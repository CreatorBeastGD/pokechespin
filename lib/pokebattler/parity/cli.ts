import { RULES, type RuleName } from "./rules";
import { compareLive, compareStored, prove } from "./run";
import { firstStep, type Difference } from "./steps";
import { readKnown, rounded, writeKnown, type Known } from "./store";

const [mode = "stored", filter = ""] = process.argv.slice(2);
const corpus = process.env.CORPUS ?? "raid-one-team";
const line = (d: Omit<Difference, "size" | "step">) => `${rounded(d.pokechespin)} / ${rounded(d.pokebattler)}`;

if (mode === "explain") await explain();
else await differences();

/** Runs the rules and writes the list of explained differences. With a filter it only shows them. */
async function explain() {
  const proofs = await prove(corpus, filter);
  const known: Known[] = proofs.flatMap((p) => p.causes.map((d) => ({ ...d, name: p.name })));
  if (filter) {
    for (const p of proofs) {
      console.log(`\n## ${p.name}`);
      for (const d of p.causes) console.log(`  ${d.step}: ${d.what}: ${line(d)} <- ${d.rules.join(", ") || "not explained"}`);
      for (const d of p.left) console.log(`  with all rules still ${d.step}: ${d.what}: ${line(d)}`);
      for (const [name, own] of Object.entries(p.single)) console.log(`    ${name || "as it is"}: ${(own.timeMs / 1000).toFixed(1)} s, ${own.deaths.toFixed(2)} fainted`);
    }
    return;
  }
  writeKnown(corpus, known);
  const names = Object.keys(RULES) as RuleName[];
  for (const name of names) {
    const mine = known.filter((k) => k.rules.includes(name));
    console.log(`${name}: ${mine.length} differences in ${new Set(mine.map((k) => k.name)).size} raids. ${RULES[name].says}`);
  }
  const open = known.filter((k) => !k.rules.length);
  console.log(`\n${known.length} differences in ${new Set(known.map((k) => k.name)).size} of ${proofs.length} raids, ${open.length} not explained`);
  for (const k of open) console.log(`  ${k.name}: ${k.step}: ${k.what}: ${line(k)}`);
  const left = proofs.flatMap((p) => p.left.map((d) => ({ ...d, name: p.name })));
  console.log(`\nWith all rules in: ${left.length} differences in ${new Set(left.map((d) => d.name)).size} raids`);
  for (const d of left) console.log(`  ${d.name}: ${d.step}: ${d.what}: ${line(d)}`);
}

async function differences() {
  const outcomes = mode === "stored" ? await compareStored(corpus) : await compareLive(corpus, filter, mode === "record");
  const known = new Map(readKnown(corpus).map((k) => [`${k.name} ${k.step} ${k.what}`, k]));
  const groups = new Map<string, { d: Difference; name: string }[]>();
  const wrong: string[] = [];
  for (const o of outcomes) {
    if (o.problem) wrong.push(`${o.name}: ${o.problem}`);
    for (const d of o.differences) {
      groups.set(`${d.step}: ${d.what}`, [...(groups.get(`${d.step}: ${d.what}`) ?? []), { d, name: o.name }]);
      const key = `${o.name} ${d.step} ${d.what}`;
      const k = known.get(key);
      known.delete(key);
      if (!k) wrong.push(`${o.name}: new: ${d.step}: ${d.what}: ${line(d)}`);
      else if (line(k) !== line(d)) wrong.push(`${o.name}: changed: ${d.step}: ${d.what}: ${line(d)}, was ${line(k)}`);
    }
  }
  console.log(`${outcomes.length} raids, ${outcomes.filter((o) => !o.problem && !o.differences.length).length} without a difference, ${outcomes.filter((o) => o.differences.length && firstStep(o.differences) === "result").length} only in the averages`);
  for (const [key, list] of groups) {
    console.log(`\n## ${key} (${list.length})`);
    for (const { d, name } of list) console.log(`  ${name}: ${line(d)}${d.size === null ? "" : ` (${(d.size * 100).toFixed(1)} %)`}`);
  }
  // Only where the causes have been looked for.
  if (mode !== "stored" || !readKnown(corpus).length) return;
  for (const k of known.values()) wrong.push(`${k.name}: gone: ${k.step}: ${k.what}: was ${line(k)}`);
  const open = readKnown(corpus).filter((k) => !k.rules.length).length;
  console.log(`\n${wrong.length ? `${wrong.length} not in the list of explained differences (${corpus}.known.tsv):` : "Every difference is in the list of explained ones"}${open ? ` (${open} of them without a known cause)` : ""}`);
  for (const text of wrong) console.log(`  ${text}`);
  if (wrong.length) process.exitCode = 1;
}
