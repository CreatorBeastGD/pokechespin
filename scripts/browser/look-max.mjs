// node scripts/browser/look-max.mjs <name...>: opens Max battles of max-cases.ts, simulates, and prints
// both columns of the comparison. Pictures go to the folder OUT. WIDTH, DARK=1 as needed.
import { start, R } from './web.mjs'; import { readFileSync } from 'node:fs';
const width = Number(process.env.WIDTH ?? 1280), dark = process.env.DARK === '1';
const w = await start({ port: Number(process.env.PORT ?? 3123), width, height: width < 600 ? 844 : 900, dark });
const { maxCases: cases } = await import('../../lib/pokebattler/parity/max-cases.ts'); const rows = Object.fromEntries(cases.map((c) => [c.name, c.address]));
for (const name of process.argv.slice(2)) {
  const p = await w.open();
  await p.goto(rows[name].replace('https://pokechespin.net', w.base));
  await p.locator('button', { hasText: /^Simulate$/ }).first().waitFor({ timeout: 60000 }); await p.waitForTimeout(2000);
  await p.locator('button', { hasText: /^Simulate$/ }).first().click();
  const box = p.locator('table', { has: p.locator('caption') }).first();
  await box.waitFor({ timeout: 20000 }); const first = (await box.innerText()).replace(/\n/g, ' | ');
  await p.getByText('Both calculations').waitFor({ timeout: 30000 }).catch(() => console.log('NO SECOND RESULT', p.errors));
  console.log(`\n${name} ${width}${dark ? ' dark' : ''}\nfirst shown: ${first}\nthen: ${(await box.innerText())}`);
  console.log('sideways scroll', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'blocked', p.blocked, 'errors', p.errors.slice(0, 5));
  await box.scrollIntoViewIfNeeded();
  if (process.env.OUT) { await p.screenshot({ path: `${process.env.OUT}/${name}-${width}${dark ? '-dark' : ''}.png` }); }
  await p.evaluate(() => scrollTo(0, 0)); if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/top-${width}${dark ? '-dark' : ''}.png` });
  await p.context().close();
}
await w.stop();
