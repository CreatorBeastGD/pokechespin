import { compareMaxCorpus } from "./max-run";
import { MAX_STEPS } from "./max-steps";

const [mode = "stored", filter = ""] = process.argv.slice(2);
const outcomes = await compareMaxCorpus(mode as "stored" | "live" | "record", filter);
const n = (v: number) => +v.toFixed(2);
for (const o of outcomes) {
  if (o.problem) console.log(`${o.name}: ${o.problem}`);
  else if (o.own && o.server) {
    const [a, b] = [o.own, o.server];
    console.log(`${o.name}: won ${n(a.wins)} / ${n(b.wins)}, boss HP taken ${n(a.removed)} / ${n(b.removed)}, ${n(a.timeMs / 1000)} / ${n(b.timeMs / 1000)} s, ${n(a.phases)} / ${b.phases} phases, fainted ${n(a.faints)} / ${b.faints}`);
  }
}
const compared = outcomes.filter((o) => !o.problem);
console.log(`\n${outcomes.length} battles, ${compared.length} compared, ${compared.filter((o) => !o.differences.length).length} without a difference (PokéChespin / Pokebattler)`);
for (const step of MAX_STEPS) {
  const whats = [...new Set(compared.flatMap((o) => o.differences.filter((d) => d.step === step).map((d) => d.what)))];
  for (const what of whats) {
    const list = compared.flatMap((o) => o.differences.filter((d) => d.step === step && d.what === what).map((d) => ({ ...d, name: o.name })));
    console.log(`\n## ${step}: ${what} (${list.length})`);
    for (const d of list) console.log(`  ${d.name}: ${n(d.pokechespin)} / ${n(d.pokebattler)}`);
  }
}
