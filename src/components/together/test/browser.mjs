/**
 * Two people and two bots in real browsers: a desktop that plays with keys and a phone that plays with touches.
 * From the calculator to the result, with a connection that breaks in between.
 *
 * See site.mjs for the build and the settings. Then: node src/components/together/test/browser.mjs
 */
import assert from "node:assert/strict";
import { BASE, SHOTS, shutFor, start, through } from "./site.mjs";

const member = (at, [id, fast, charged, second]) =>
  `&attacker${at}=${id}&attacker_fast_attack${at}=${fast}&attacker_cinematic_attack${at}=${charged}${second ? `&attacker_cinematic_attack${at}_2=${second}` : ""}&attacker_stats${at}=45,15,15,15&attacker_max_moves${at}=3,3,3`;
const TEAM = [["METAGROSS", "BULLET_PUNCH_FAST", "METEOR_MASH", "EARTHQUAKE"], ["CHARIZARD", "FIRE_SPIN_FAST", "BLAST_BURN"], ["BLISSEY", "POUND_FAST", "HYPER_BEAM"]];
const CALCULATOR = `/dynamax?num_members=4&raid_mode=raid-t3-dmax&weather=EXTREME&defender=CRYOGONAL&defender_fast_attack=AURORA_BEAM&defender_cinematic_attack=NIGHT_SLASH&strategy=dmg,dmg,tank,heal${TEAM.map((m, i) => member(`1${i + 1}`, m)).join("")}`;

/** With these seeds the boss aims its first attack at the phone, and at the one who plays alone. */
const PHONE_FIRST = 10;
const FIRST_SEAT_FIRST = 9;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const open = await start();
  const ann = await open("desktop", { viewport: { width: 1280, height: 860 } }, PHONE_FIRST);
  const ben = await open("phone", { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

  // From the calculator to a room.
  await ann.goto(BASE + CALCULATOR);
  await ann.getByRole("button", { name: "Play together" }).click({ timeout: 30000 });
  await ann.getByLabel("Your name").fill("Ann");
  await ann.getByRole("button", { name: "Make the room" }).waitFor();
  await ann.screenshot({ path: `${SHOTS}/desktop-1-make.png`, fullPage: true });
  await ann.getByRole("button", { name: "Make the room" }).click();
  const link = await ann.getByLabel("Link to this room").inputValue();
  assert.match(link, /\/together\?room=\w+$/);
  assert.equal(await ann.evaluate(() => location.href), link);
  await wait(1500);
  assert.equal(ann.sockets, 1, "whoever makes a room has one connection");
  // The waiting room: the start and the way to bring friends are on the screen, without scrolling.
  const onScreen = (page, name, role = "button") => page.getByRole(role, { name, exact: true }).evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); });
  assert.ok(await onScreen(ann, "Start") && await onScreen(ann, "Link to this room", "textbox"));
  await ann.shot("2-waiting-room");

  // The phone comes in by the link and changes its team.
  await ben.goto(link);
  await ben.getByLabel("Your name").fill("Ben");
  await ben.shot("1-invited");
  await ben.getByRole("button", { name: "Join the room" }).tap();
  await ben.getByText("trainers are here").waitFor();
  assert.ok(await onScreen(ben, "I am ready") && await onScreen(ben, "Link to this room", "textbox"));
  await ben.shot("2-waiting-room");
  await ben.getByText("What each Pokémon does").waitFor();
  await ben.getByRole("button", { name: "Change" }).tap();
  await ben.getByLabel("Choose another Pokémon").fill("excad");
  await ben.getByRole("button", { name: "Excadrill" }).first().tap();
  await ben.getByLabel("Max Spirit").selectOption("2");
  await ben.screenshot({ path: `${SHOTS}/phone-2-lobby-team.png`, fullPage: true });
  await ben.fits();
  await ben.getByRole("button", { name: "Done" }).tap();
  await ann.getByText("Ben", { exact: true }).waitFor();
  await ben.getByRole("button", { name: "I am ready" }).tap();
  await ben.getByText("Waiting for one more trainer").waitFor();
  await ann.screenshot({ path: `${SHOTS}/desktop-2-lobby.png`, fullPage: true });
  await ann.getByRole("button", { name: "I am ready" }).click();

  await Promise.all([ann, ben].map((p) => p.getByText("Tap to attack").waitFor()));
  await Promise.all([ann.shot("3-countdown"), ben.shot("3-countdown")]);
  await wait(3200);

  // The desktop holds the key and dodges when it is told to. The phone taps.
  const touch = await ben.context().newCDPSession(ben);
  const swipe = async () => {
    const at = (x) => [{ x, y: 430 }];
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: at(120) });
    await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: at(260) });
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  const seen = new Set();
  const once = async (page, name) => {
    if (seen.has(`${page.who} ${name}`)) return;
    seen.add(`${page.who} ${name}`);
    await page.shot(name);
  };
  const over = (page) => page.getByText("Your battle").isVisible();
  const parts = new Map(), swapped = new Set();
  const swaps = (page) => page.getByRole("list", { name: "Your Pokémon" }).locator("button:not([disabled])");
  const canSwap = async (page) => (await page.getByText("Max move ").isVisible()) && (await swaps(page).count()) > 0;
  const play = async (page, hands) => {
    const until = Date.now() + 240000;
    while (!(await over(page)) && !page.stop) {
      assert.ok(Date.now() < until, "the battle does not end");
      await wait(60);
      if (page.away) continue;
      const now = await page.evaluate(() => {
        const button = (text) => [...document.querySelectorAll("button")].find((b) => b.innerText.replace(/\s+/g, " ").includes(text));
        const can = (text) => { const b = button(text); return Boolean(b && !b.disabled); };
        return { alarm: can("Dodge now!"), orb: can("Take it"), choose: can("Max Attack"), spirit: can("Max Spirit"), charged: [...document.querySelectorAll("button.border-white")].some((b) => !b.disabled), field: Boolean(document.querySelector("[data-field]")), entrance: document.body.innerText.includes("Max phase starts"), max: document.body.innerText.includes("Max move ") };
      }).catch(() => null);
      if (!now?.field) continue;
      const part = now.entrance ? "entrance" : now.max ? "turns" : "fight";
      const last = (parts.get(page) ?? []).at(-1);
      if (last?.part !== part) parts.set(page, [...(parts.get(page) ?? []), { part, at: Date.now() }]);
      if (now.entrance) {
        const since = Date.now() - parts.get(page).at(-1).at;
        if (since < 1000) await once(page, "5-entrance-a");
        if (since > 6500) await once(page, "5-entrance-b");
        if (since > 2000 && !swapped.has(page)) { swapped.add(page); assert.ok(await hands.swap(), "a swap during the entrance"); }
      }
      else if (now.choose) { await once(page, "5-max-phase"); await hands.choose(); await wait(250); assert.ok(!(await canSwap(page)), "no swap during the turns"); }
      else if (now.max) await once(page, "6-max-waiting");
      else if (now.alarm) { await once(page, "4-dodge-now"); await hands.dodge(); await wait(300); }
      else if (now.orb) { await once(page, "4-orb"); await hands.orb(); await wait(300); }
      else if (now.charged) await hands.charged();
      else await hands.attack();
    }
  };
  const keysOf = (page) => {
    let down = false;
    return {
      attack: async () => { if (!down) { await page.keyboard.down("w"); down = true; } },
      dodge: () => page.keyboard.press("a"),
      orb: () => page.keyboard.press("s"),
      charged: () => page.keyboard.press("q"),
      swap: async () => { const n = await swaps(page).count(); if (down) { await page.keyboard.up("w"); down = false; } await page.keyboard.press("i"); await page.keyboard.press("o"); return n; },
      choose: async () => { if (down) { await page.keyboard.up("w"); down = false; } await page.keyboard.press("w"); },
    };
  };
  const fingers = {
    attack: () => ben.touchscreen.tap(200, 430),
    dodge: swipe,
    orb: () => ben.getByRole("button", { name: "Max orb" }).tap({ timeout: 500 }).catch(() => {}),
    charged: () => ben.locator("button.border-white:not([disabled])").first().tap({ timeout: 500 }).catch(() => {}),
    swap: async () => { const n = await swaps(ben).count(); await swaps(ben).first().tap({ timeout: 500 }).catch(() => {}); return n; },
    choose: () => ben.getByRole("button", { name: "Max Guard" }).tap({ timeout: 500 }).catch(() => {}),
  };
  const cut = async () => {
    await wait(9000);
    await Promise.all([ann.shot("4-battle"), ben.shot("4-battle")]);
    await ben.fits();
    // The phone's connection goes quiet, and for some seconds nobody gets in.
    const pair = through.filter((p) => !p.from.destroyed)[1];
    ben.away = true;
    pair.shut = true;
    shutFor(7000);
    await ben.getByText("Connection lost").waitFor({ timeout: 6000 });
    await ben.shot("5-connection-lost");
    await ben.getByText("Connection lost").waitFor({ state: "hidden", timeout: 15000 });
    ben.away = false;
    console.log("the phone is back in its seat");
  };
  await Promise.all([play(ann, keysOf(ann)), play(ben, fingers), cut()]);
  // Only whole phases of the one whose connection stayed.
  const seconds = parts.get(ann).flatMap(({ part, at }, i, all) => (all[i + 1] && part !== "fight" ? [[part, (all[i + 1].at - at) / 1000]] : []));
  console.log(seconds.map(([part, s]) => `${part} ${s.toFixed(1)} s`).join(", "));
  const whole = seconds.slice(0, 2);
  assert.ok(Math.abs(whole[0][1] - 8) < 0.7 && (seconds.length < 4 || Math.abs(whole[1][1] - 9) < 0.7), "8 seconds to swap, 9 for the moves");

  for (const page of [ann, ben]) await page.getByText("battles.").waitFor({ timeout: 60000 }).catch(() => console.log("no answer of the simulator"));
  await ann.screenshot({ path: `${SHOTS}/desktop-7-result.png`, fullPage: true });
  await ben.screenshot({ path: `${SHOTS}/phone-7-result.png`, fullPage: true });
  await ben.fits();
  const [a, b] = [await ann.text(), await ben.text()];
  const numbers = (text) => /Your battle.*?Fainted (.*?)The simulator/.exec(text)?.[1].replace(/You|Ann|Ben/g, "-");
  console.log(numbers(a));
  assert.equal(numbers(a), numbers(b), "both see the same battle");

  const dodges = (text, name) => Number(new RegExp(`Your battle.*?${name} \\d+ \\d+% (\\d+)`).exec(text)?.[1]);
  assert.ok(dodges(b, "You") >= 1, "the phone has dodged");

  // Again, with the same people.
  await ann.getByRole("button", { name: "New battle" }).click();
  await ben.getByText("want to play again").waitFor();
  await ben.getByRole("button", { name: "Back to the room" }).tap();
  await ben.getByRole("button", { name: "I am ready" }).tap();
  await Promise.all([ann, ben].map((p) => p.getByText("Tap to attack").waitFor()));
  // Loading the page again leads back into the battle.
  await ben.reload();
  await ben.locator("[data-field]").waitFor({ timeout: 15000 });
  await ben.getByRole("button", { name: "Leave" }).tap();
  await ben.getByRole("button", { name: "Press again to leave" }).tap();
  await ben.getByRole("button", { name: "Make the room" }).waitFor();

  // Alone with three bots, from scratch, on a small phone and in the dark.
  const eve = await open("alone", { viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, colorScheme: "dark" }, FIRST_SEAT_FIRST);
  await eve.addInitScript(() => localStorage.setItem("darkMode", "true"));
  await eve.goto(`${BASE}/together`);
  await eve.getByLabel("Your name").fill("Evelyn of the North");
  await eve.getByLabel("Difficulty").selectOption({ label: "Tier 5 Max Battle" });
  await eve.locator("label", { hasText: /^\s*Boss/ }).locator("select").selectOption({ label: "Raikou" });
  await eve.getByLabel("Spread attack, hits everybody").selectOption({ label: "Wild Charge (Electric)" });
  await eve.getByLabel("Focus attack, hits one trainer").selectOption({ label: "Thunderbolt (Electric)" });
  for (const [i, name] of ["Metagross", "Charizard", "Blissey"].entries()) {
    await eve.getByRole("group", { name: "Your team" }).getByRole("button").nth(i).click();
    await eve.getByLabel("Search for a Pokémon").fill(name);
    await eve.getByRole("listitem").getByRole("button", { name, exact: true }).first().click();
  }
  await eve.screenshot({ path: `${SHOTS}/alone-1-make.png`, fullPage: true });
  await eve.fits();
  await eve.getByRole("button", { name: "Make the room" }).click();
  await eve.getByRole("button", { name: /ready|Start/ }).waitFor();
  await eve.screenshot({ path: `${SHOTS}/alone-2-lobby.png`, fullPage: true });
  await eve.getByRole("button", { name: /ready|Start/ }).click();
  await eve.getByText("Tap to attack").waitFor();
  await wait(3200);
  await Promise.all([play(eve, keysOf(eve)), eve.waitForFunction(() => document.body.innerText.includes("Max move 2"), null, { timeout: 90000, polling: "raf" }).then(() => { eve.stop = true; })]);
  assert.ok(seen.has("alone 4-dodge-now"), "there was something to dodge");
  await eve.fits();

  console.log({ annFights: ann.fights, benFights: ben.fights });
  assert.deepEqual([...ann.broken, ...ben.broken, ...eve.broken], []);
  console.log("everything ok");
}

main().then(() => process.exit(0), (error) => {
  console.error(error);
  process.exit(1);
});
