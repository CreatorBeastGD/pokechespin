// node scripts/browser/look-teams.mjs <one/name, teams/name, solo/name>: one team, several teams and the Solo Multi-simulator in the built site.
// Prints both boxes and the time of each calculation (median of RUNS clicks). Pictures go to OUT.
import { start, R } from './web.mjs'; import { readFileSync } from 'node:fs';
const RUNS = Number(process.env.RUNS ?? 5), width = Number(process.env.WIDTH ?? 1280), dark = process.env.DARK === '1';
const w = await start({ port: Number(process.env.PORT ?? 3132), width, height: 900, dark });
const list = (corpus) => readFileSync(`${R}lib/pokebattler/parity/${corpus}.tsv`, 'utf8').trim().split('\n').map((l) => l.split('\t'));
const rows = Object.fromEntries([...list('raid-one-team').map(([n, a]) => [`one/${n}`, a]), ...list('raid-several-teams').map(([n, a]) => [`teams/${n}`, a]), ...list('raid-solo-multisim').map(([n, a]) => [`solo/${n}`, a])]);
const median = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
const cells = (box) => box.locator('tr').evaluateAll((trs) => trs.map((tr) => [...tr.children].map((c) => c.textContent)));
for (const name of process.argv.slice(2)) {
  const solo = name.startsWith('solo/');
  const p = await w.open();
  await p.goto(rows[name].replace('https://pokechespin.net', w.base));
  await p.getByText('Advanced simulation (random)').waitFor({ timeout: 60000 }); await p.waitForTimeout(2000);
  const button = p.locator('button', { hasText: /^Simulate$/ }).nth(solo ? 1 : 0);
  const own = [];
  for (let i = 0; i < RUNS; i++) {
    await button.click();
    const box = p.locator('table', { has: p.locator('caption', { hasText: 'Both calculations' }) }).first();
    if (solo) await p.getByText('Loading...').first().waitFor({ timeout: 5000 }).catch(() => {});
    await box.waitFor({ timeout: 240000 }).catch(() => {});
    if (solo) await p.getByText('Loading...').first().waitFor({ state: 'hidden', timeout: 240000 });
    await p.waitForTimeout(300);
    const table = await cells(box); if (i === 0) { console.log(`\n${name}`); table.forEach((r) => console.log('  ' + r.join(' | '))); }
    const text = table.at(-1)[1]; const ms = /([\d.]+) (ms|s)/.exec(text); own.push(text.startsWith('under') ? 1 : Number(ms[1]) * (ms[2] === 's' ? 1000 : 1));
  }
  console.log(`  PokéChespin, ${RUNS} clicks: ${own.join(', ')} ms, median ${median(own)} ms`);
  console.log('  asked', p.posts.length, 'times;', 'sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'errors', p.errors.filter((e) => !/ERR_FAILED/.test(e)).slice(0, 4));
  if (process.env.OUT) { await p.locator('table', { has: p.locator('caption', { hasText: 'Both calculations' }) }).first().scrollIntoViewIfNeeded(); await p.screenshot({ path: `${process.env.OUT}/${name.replace('/', '-')}-${width}${dark ? '-dark' : ''}.png` }); }
  await p.context().close();
}
await w.stop();
