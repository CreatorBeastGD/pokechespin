/**
 * Teams for a role: from a Pokebox on the calculator, in a new room and in the lobby, and for the bots.
 * With a made-up Pokebox; no profile is asked for. See site.mjs for the build and the settings. Then:
 *   node src/components/together/test/teams.mjs
 */
import assert from "node:assert/strict";
import { BASE, SHOTS, start } from "./site.mjs";

const mon = (id, pokemon, level, quickMove, cinematicMove, max, more = {}) => ({
  id, pokemon, name: "", cp: 2000 + id, level: String(level), individualAttack: 15, individualDefense: 14, individualStamina: 13, quickMove, cinematicMove,
  dynamax: true, maxPowerLevel: max[0], maxShieldLevel: max[1], maxHealLevel: max[2], ...more,
});
const BOX = [
  mon(1, "EXCADRILL", 40, "MUD_SHOT_FAST", "DRILL_RUN", [3, 0, 0]),
  mon(2, "BLISSEY", 35.5, "POUND_FAST", "HYPER_BEAM", [1, 3, 3]),
  mon(3, "METAGROSS", 50, "BULLET_PUNCH_FAST", "METEOR_MASH", [2, 2, 0]),
  mon(4, "VENUSAUR", 30, "VINE_WHIP_FAST", "FRENZY_PLANT", [1, 1, 1], { gigantamax: true }),
  mon(5, "SNORLAX", 50, "LICK_FAST", "BODY_SLAM", [1, 0, 0]),
  mon(6, "GARCHOMP", 50, "MUD_SHOT_FAST", "OUTRAGE", [1, 0, 0], { dynamax: false }),
];
const RAIKOU = "&defender=RAIKOU&defender_fast_attack=THUNDERBOLT&defender_cinematic_attack=WILD_CHARGE";
const CALCULATOR = `/dynamax?num_members=4&raid_mode=raid-t5-dmax&weather=EXTREME&strategy=heal,dmg,tank,dmg`;
const SIZES = [["desktop", { viewport: { width: 1280, height: 900 } }, false], ["small", { viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }, true]];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const openPage = await start();
  for (const [size, options, dark] of SIZES) {
    const open = async (who, box) => {
      const page = await openPage(`${size}-${who}`, options, 9);
      await page.addInitScript((on) => { localStorage.setItem("darkMode", String(on)); localStorage.setItem("pokeboxId", "4711"); }, dark);
      await page.route("**/profiles/**", (route) => route.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ pokemon: box }) }));
      page.box = () => page.locator("[data-pokebox-button]").click({ timeout: 30000 });
      page.dialog = page.getByRole("dialog");
      page.role = (name) => page.dialog.getByRole("group").getByRole("button", { name });
      return page;
    };
    const query = (page) => page.evaluate(() => Object.fromEntries(new URLSearchParams(location.search)));

    // The calculator: without a boss, with one, and with too few Pokémon.
    const calc = await open("calculator", BOX);
    await calc.goto(BASE + CALCULATOR);
    await calc.box();
    await calc.dialog.getByText("Choose the boss and its attacks first").waitFor();
    await wait(700);
    await calc.shot("1-no-boss");
    await calc.goto(BASE + CALCULATOR + RAIKOU);
    await wait(1500);
    await calc.box();
    await calc.dialog.getByText("Fill the team for a role against Raikou").waitFor();
    await calc.dialog.getByText("This trainer plays as healer").waitFor();
    await wait(700);
    await calc.shot("2-roles");
    // The calculator's own header is wider than a small phone, so only the window is measured.
    const fit = await calc.dialog.evaluate((box) => ({ wide: box.offsetWidth, screen: window.innerWidth, over: [...box.querySelectorAll("*")].filter((e) => !e.closest(".sr-only") && e.getBoundingClientRect().right > box.getBoundingClientRect().right + 1).map((e) => e.outerHTML.slice(0, 120)) }));
    assert.ok(fit.wide <= fit.screen && !fit.over.length, JSON.stringify(fit));
    await calc.role("Healer").click();
    await calc.dialog.waitFor({ state: "detached" });
    await wait(900);
    const filled = await query(calc);
    console.log(size, [1, 2, 3].map((slot) => `${filled[`attacker1${slot}`]} ${filled[`attacker_stats1${slot}`]} ${filled[`attacker_max_moves1${slot}`]}`).join(" | "));
    assert.equal(filled.attacker11, "BLISSEY");
    assert.equal(filled.attacker_stats11, "35.5,15,14,13");
    assert.equal(filled.attacker_max_moves11, "1,3,3");
    assert.equal(new Set([filled.attacker11, filled.attacker12, filled.attacker13]).size, 3);
    assert.equal(filled.attacker21, undefined);
    await calc.shot("3-filled");

    const few = await open("few", BOX.slice(3));
    await few.goto(BASE + CALCULATOR + RAIKOU);
    await wait(1500);
    await few.box();
    await few.dialog.getByText("Only 2 Pokémon of this Pokebox can Dynamax").waitFor();
    await wait(700);
    await few.shot("4-few");
    await few.role("Tank").click();
    await wait(900);
    const two = await query(few);
    assert.ok(two.attacker11 && two.attacker12 && !two.attacker13);

    // Playing together: the own team from the Pokebox, the bots with their roles.
    const room = await open("together", BOX);
    await room.goto(`${BASE}/together`);
    await room.getByLabel("Your name").fill("Ann");
    assert.equal(await room.getByText("Choose the boss to see its team.").count(), 3);
    await room.getByLabel("Difficulty").selectOption({ label: "Tier 5 Max Battle" });
    await room.locator("label", { hasText: /^\s*Boss/ }).locator("select").selectOption({ label: "Raikou" });
    await room.box();
    await wait(700);
    await room.shot("5-roles");
    await room.role("Attacker").click();
    await room.dialog.waitFor({ state: "detached" });
    const own = room.getByRole("group", { name: "Your team" });
    await own.getByText("Excadrill").waitFor();
    assert.equal(await own.getByText(/^Pokémon \d$/).count(), 0);
    const seat = (place) => room.getByRole("group", { name: `Seat ${place}` });
    const teamOf = async (place) => (await seat(place).innerText()).split("\n").find((line) => line.startsWith("The best team"));
    const before = [await teamOf(2), await teamOf(3), await teamOf(4)];
    console.log(size, before.join(" / "));
    assert.equal(new Set(before).size, 3);
    assert.equal(await seat(2).getByRole("combobox", { name: /^Level/ }).inputValue(), "40");
    assert.equal(await seat(2).getByLabel("Max moves").inputValue(), "2");
    await seat(2).getByRole("combobox", { name: /^Level/ }).selectOption("50");
    await seat(2).getByLabel("Max moves").selectOption("3");
    await seat(3).getByLabel("Role").selectOption("attack");
    assert.equal(await teamOf(3), before[2]);
    await wait(1500);
    await room.fits();
    await room.screenshot({ path: `${SHOTS}/${size}-together-6-make.png`, fullPage: true });
    let sent = null;
    room.on("websocket", (socket) => socket.on("framesent", ({ payload }) => { const message = JSON.parse(payload); if (message.type === "create") sent = message.setup; }));
    await room.getByRole("button", { name: "Make the room" }).click();
    await room.getByLabel("Link to this room").waitFor();
    assert.deepEqual(sent.seats[1].team.map((m) => [m.stats[0], ...m.maxMoves]), Array(3).fill([50, 3, 3, 3]));
    assert.deepEqual(sent.seats[3].team.map((m) => [m.stats[0], ...m.maxMoves]), Array(3).fill([40, 2, 2, 2]));
    await wait(1500);
    assert.equal(room.sockets, 1);

    // In the lobby, and back into it after loading the page again.
    await room.getByRole("button", { name: "Change" }).click();
    await room.box();
    await room.role("Tank").click();
    await room.dialog.waitFor({ state: "detached" });
    await room.getByRole("button", { name: "Done" }).click();
    await wait(500);
    await room.fits();
    await room.screenshot({ path: `${SHOTS}/${size}-together-7-lobby.png`, fullPage: true });
    const team = await room.locator("section", { hasText: "Your team" }).innerText();
    const address = room.url();
    await room.reload();
    await room.getByLabel("Link to this room").waitFor();
    assert.equal(room.url(), address);
    assert.equal(await room.locator("section", { hasText: "Your team" }).innerText(), team);
    await wait(1500);
    assert.equal(room.sockets, 2, "one more connection after loading the page again");
    await room.getByRole("button", { name: "Leave" }).click();
    await room.getByRole("button", { name: "Make the room" }).waitFor();
    assert.ok(room.url().endsWith("/together"));

    // Teams of the calculator stay until the visitor wants others.
    const given = await open("given", BOX);
    const teams = [1, 2].map((m) => BOX.slice(0, 3).map((p, i) => `&attacker${m}${i + 1}=${p.pokemon}&attacker_fast_attack${m}${i + 1}=${p.quickMove}&attacker_cinematic_attack${m}${i + 1}=${p.cinematicMove}`).join("")).join("");
    await given.goto(`${BASE}/together${CALCULATOR.replace("/dynamax", "")}${RAIKOU}${teams}`);
    const second = given.getByRole("group", { name: "Seat 2" });
    await second.getByText("The team from the calculator: Excadrill, Blissey, Metagross").waitFor({ timeout: 30000 });
    await second.scrollIntoViewIfNeeded();
    await wait(800);
    await given.shot("8-given");
    await second.getByRole("button", { name: "Use the best team for this role" }).click();
    await second.getByText("The best team for this role").waitFor();
    await second.getByRole("button", { name: "Use the team from the calculator" }).click();
    await second.getByText("The team from the calculator: Excadrill").waitFor();

    assert.deepEqual([calc, few, room, given].flatMap((page) => page.broken), []);
  }
  console.log("everything ok");
}

main().then(() => process.exit(0), (error) => {
  console.error(error);
  process.exit(1);
});
