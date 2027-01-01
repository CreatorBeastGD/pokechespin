/**
 * The built site, a room server and real browsers, for browser.mjs and teams.mjs.
 *
 * Build the site first, with the room server at the address that this file uses:
 *   NEXT_PUBLIC_ROOM_SERVER=ws://127.0.0.1:8791 npm run build
 * SHOTS is a folder for the pictures, PLAYWRIGHT_FROM one whose node_modules has playwright-core.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import net from "node:net";

const ROOT = new URL("../../../../", import.meta.url).pathname;
const { chromium } = createRequire(`${process.env.PLAYWRIGHT_FROM ?? ROOT}/package.json`)("playwright-core");
export const SHOTS = process.env.SHOTS ?? "/tmp/together";
const [SITE, DOOR, ROOMS] = [3217, 8791, 8792];
export const BASE = `http://127.0.0.1:${SITE}`;
mkdirSync(SHOTS, { recursive: true });

const started = [];
const run = (command, args, env = {}) => {
  const child = spawn(command, args, { cwd: ROOT, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "inherit"], detached: true });
  started.push(child);
  return new Promise((resolve, reject) => {
    child.stdout.on("data", (text) => /Ready|open on port/.test(text) && resolve(child));
    child.on("exit", (code) => reject(new Error(`${args.join(" ")} ended with ${code}`)));
  });
};
const stop = () => started.splice(0).forEach((child) => { try { process.kill(-child.pid); } catch {} });
process.on("exit", stop);

// A door in front of the room server, which can be shut for one visitor.
/** The connections to the room server, the oldest first. */
export const through = [];
const door = net.createServer((from) => {
  const to = net.connect(ROOMS, "127.0.0.1");
  const pair = { from, to, shut: false };
  through.push(pair);
  from.on("data", (bytes) => pair.shut || to.write(bytes));
  to.on("data", (bytes) => pair.shut || from.write(bytes));
  for (const [a, b] of [[from, to], [to, from]]) a.on("close", () => b.destroy()).on("error", () => b.destroy());
});
let closedUntil = 0;
/** For so long nobody gets in. */
export const shutFor = (ms) => { closedUntil = Date.now() + ms; };
door.on("connection", (socket) => Date.now() < closedUntil && socket.destroy());

/** `await start()` once, then a browser window with `open`. */
export async function start() {
  await run("npx", ["tsx", "multiplayer/server/main.ts"], { PORT: String(ROOMS), GAME_DATA: process.env.GAME_DATA ?? "", BOT_API: process.env.BOT_API ?? "none", NEXT_PUBLIC_POKEBATTLER_API: "https://fight-beta.pokebattler.com/", NEXT_PUBLIC_API_URL: "https://pokemon-go-api.github.io/pokemon-go-api/api/" });
  await new Promise((resolve) => door.listen(DOOR, "127.0.0.1", resolve));
  await run("npx", ["next", "start", "-p", String(SITE)]);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const open = async (who, options, seed) => {
    const context = await browser.newContext(options);
    // A known order of the boss's attacks, so that each run has something to dodge.
    await context.addInitScript((known) => {
      const { send } = WebSocket.prototype;
      WebSocket.prototype.send = function (text) {
        const message = JSON.parse(text);
        if (message.type === "create") message.setup.seed = known;
        send.call(this, JSON.stringify(message));
      };
    }, seed);
    // Nothing of a test goes to the author's services.
    await context.route((url) => /(^|\.)(pokechespin\.net|vercel\.app|vercel-insights\.com|googlesyndication\.com|buymeacoffee\.com)$/.test(url.hostname) || url.pathname.startsWith("/api/challenge"), (route) => route.abort());
    // Its notice would cover the buttons of a small screen.
    await context.addCookies([{ name: "cookieConsent", value: "true", url: BASE }]);
    const page = await context.newPage();
    page.who = who;
    page.broken = [];
    page.fights = [];
    page.sockets = 0;
    page.on("websocket", () => page.sockets++);
    page.on("pageerror", (error) => {
      // At once: a check that stops early would not show it.
      console.log(`${who}: ${error.stack ?? error}`);
      page.broken.push(String(error));
    });
    page.on("console", (message) => message.type() === "error" && !/Failed to load resource|WebSocket|ERR_FAILED|Error fetching completions/.test(message.text()) && page.broken.push(message.text()));
    page.on("response", (response) => response.url().endsWith("/fights") && page.fights.push(response.status()));
    page.shot = (name) => page.screenshot({ path: `${SHOTS}/${who}-${name}.png` });
    page.text = async () => (await page.locator("body").innerText()).replace(/\s+/g, " ");
    page.fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${who}: the page is wider than the screen`);
    return page;
  };
  return open;
}
