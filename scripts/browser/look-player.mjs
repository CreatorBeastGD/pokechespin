// node scripts/browser/look-player.mjs <teams/name, solo/name, max/name>: opens the realtime player with the
// server's battle and takes pictures at some moments. AT="5,40%,95%" are seconds or shares of the battle.
// WIDTH, HEIGHT, DARK=1, FOLLOW=2 (second trainer), PORT and OUT as needed.
import { start, R } from './web.mjs'; import { readFileSync } from 'node:fs';
const width = Number(process.env.WIDTH ?? 1280), dark = process.env.DARK === '1', follow = Number(process.env.FOLLOW ?? 1);
const height = Number(process.env.HEIGHT ?? (width < 600 ? 844 : 900));
const moments = (process.env.AT ?? '4,20%,45%,70%,99.9%').split(',');
const w = await start({ port: Number(process.env.PORT ?? 3143), width, height, dark });
const list = (corpus) => readFileSync(`${R}lib/pokebattler/parity/${corpus}.tsv`, 'utf8').trim().split('\n').map((l) => l.split('\t'));
const { maxCases } = await import('../../lib/pokebattler/parity/max-cases.ts');
const rows = Object.fromEntries([
  ...list('raid-several-teams').map(([n, a]) => [`teams/${n}`, a]), ...list('raid-solo-multisim').map(([n, a]) => [`solo/${n}`, a]),
  ...maxCases.map((c) => [`max/${c.name}`, c.address]),
]);
for (const name of process.argv.slice(2)) {
  const p = await w.open();
  await p.goto(rows[name].replace('https://pokechespin.net', w.base));
  const simulate = p.locator('button', { hasText: /^Simulate$/ });
  await simulate.first().waitFor({ timeout: 60000 }); await p.waitForTimeout(3000);
  const chunks = () => p.evaluate(() => performance.getEntriesByType('resource').filter((e) => e.name.endsWith('.js')).length);
  await simulate.nth(name.startsWith('solo/') ? 1 : 0).click();
  const open = p.getByRole('button', { name: /^Watch this battle in real time/ });
  await open.waitFor({ timeout: 240000 });
  const [asked, before] = [p.posts.length, await chunks()];
  const save = (what) => process.env.OUT && p.screenshot({ path: `${process.env.OUT}/player-${name.replace('/', '-')}-${width}${dark ? '-dark' : ''}-${what}.png` });
  const sideways = () => p.evaluate(() => document.documentElement.scrollWidth - innerWidth); const wide = await sideways();
  await open.scrollIntoViewIfNeeded(); await save('button');
  await open.click();
  const time = p.getByLabel('Time in the battle'); await time.waitFor({ timeout: 30000 });
  console.log(`\n${name} ${width}${dark ? ' dark' : ''}: scripts loaded by opening it ${await chunks() - before}`);
  if (follow > 1 && !name.startsWith('solo/')) await p.locator('[aria-label^="Trainers"] button').nth(follow - 1).click();
  const duration = Number(await time.getAttribute('max'));
  for (const moment of moments) {
    const at = moment.endsWith('%') ? (duration * parseFloat(moment)) / 100 : Number(moment) * 1000;
    await time.evaluate((input, value) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }, String(at));
    await p.waitForTimeout(900); await save(moment.replace('%', 'p'));
    console.log(`  ${moment}: ${Math.round(Number(await time.inputValue()) / 1000)} s of ${Math.round(duration / 1000)} s`);
  }
  // Speed: how far the battle is after three seconds at each of them. Then pause and restart.
  for (const speed of ['1x', '2x', '4x']) {
    await p.getByRole('button', { name: 'Restart' }).click(); await p.getByRole('button', { name: speed, exact: true }).click();
    const from = Number(await time.inputValue()); const began = Date.now(); await p.waitForTimeout(3000);
    console.log(`  ${speed}: ${((Number(await time.inputValue()) - from) / (Date.now() - began)).toFixed(2)} times real time`);
  }
  const frames = await p.evaluate(() => new Promise((done) => { let n = 0; const t = performance.now(); const f = () => { n++; if (performance.now() - t < 3000) requestAnimationFrame(f); else done(n / 3); }; f(); }));
  await p.getByRole('button', { name: 'Pause' }).click(); const stood = await time.inputValue(); await p.waitForTimeout(500);
  console.log(`  frames per second at 4x ${frames.toFixed(0)}, paused ${stood === await time.inputValue()}, scroll sideways ${await sideways()} (page without it ${wide})`);
  await save('paused');
  await p.keyboard.press('Escape'); await time.waitFor({ state: 'detached', timeout: 5000 });
  console.log(`  closed; requests to the server while it was open: ${p.posts.length - asked}; author's hosts asked: ${p.blocked.filter((u) => /api\/challenge/.test(u)).length}; errors`, p.errors.filter((e) => !/ERR_FAILED|status of|imgur/.test(e)).slice(0, 5));
  await p.context().close();
}
await w.stop();
