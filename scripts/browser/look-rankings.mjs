// node scripts/browser/look-rankings.mjs <name...>: opens the Max rankings of bosses of the corpus and prints
// both lists and their times. RUNS visits with an empty cache, each followed by a reload; the times are medians.
// Pictures go to the folder OUT. WIDTH, DARK=1 as needed. FAIL=1: the server's rankings answer 503.
import { start, R } from './web.mjs'; import { readFileSync } from 'node:fs';
const width = Number(process.env.WIDTH ?? 1280), dark = process.env.DARK === '1', runs = Number(process.env.RUNS ?? 1);
const w = await start({ port: Number(process.env.PORT ?? 3124), width, height: width < 600 ? 844 : 900, dark });
const rows = Object.fromEntries(readFileSync(R + 'lib/pokebattler/parity/max-rankings.tsv', 'utf8').trim().split('\n').map((l) => l.split('\t')));
const median = (v) => v.sort((a, b) => a - b)[v.length >> 1];
const ms = (text, who) => { const m = text.match(new RegExp(who + ' ([\\d.]+) (ms|s)')); return m ? Number(m[1]) * (m[2] === 's' ? 1000 : 1) : NaN; };
for (const name of process.argv.slice(2)) {
  const times = {}; const note = (key, value) => (times[key] ??= []).push(value);
  for (let run = 0; run < runs; run++) {
    const p = await w.open();
    if (process.env.FAIL === '1') await p.route(/\/raids\/defenders\//, (r) => r.fulfill({ status: 503, headers: { 'Access-Control-Allow-Origin': '*' }, body: '' }));
    for (const visit of ['first', 'again']) {
      await (visit === 'first' ? p.goto(rows[name].replace('https://pokechespin.net', w.base)) : p.reload());
      await p.getByText('Best Attackers: Pokebattler server').waitFor({ timeout: 60000 }).catch(async (e) => { console.log(name, 'run', run, visit, 'the page did not load', p.errors); await w.stop(); throw e; });
      if (process.env.FAIL === '1') await p.getByRole('alert').nth(1).waitFor({ timeout: 20000 });
      else await p.getByText(/^Time: /).nth(1).waitFor({ timeout: 20000 });
      const lines = await p.getByText(/^Time: /).allInnerTexts();
      ['attackers', 'tanks'].forEach((list, i) => lines[i] && ['PokéChespin', 'Pokebattler server'].forEach((who) => note(`${list}, ${who}, ${visit}`, ms(lines[i], who))));
    }
    if (run === 0) {
      const cards = p.locator('.big-box > *');
      for (const card of await cards.all()) console.log((await card.innerText()).replace(/\n+/g, ' | ').slice(0, 900) + '\n');
      const chargers = p.locator('button', { hasText: /^Chargers$/ });
      if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/${name}-${width}${dark ? '-dark' : ''}${process.env.FAIL ? '-fail' : ''}.png`, fullPage: true });
      await chargers.click(); await p.getByText('Best Chargers: Pokebattler server').waitFor();
      if (!process.env.FAIL) { await p.getByText(/^Time: /).nth(1).waitFor(); console.log(await p.getByText(/^Time: /).nth(1).innerText()); }
      console.log(name, width, 'sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'blocked', p.blocked.length, 'hosts', [...p.hosts], 'errors', p.errors.slice(0, 5));
    }
    await p.context().close();
  }
  for (const [key, v] of Object.entries(times)) console.log(`${name} ${key}: ${median(v)} ms (${v.length} runs, ${v[0]} to ${v[v.length - 1]})`);
}
await w.stop();
