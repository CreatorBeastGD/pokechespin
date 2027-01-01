/**
 * Measures room servers with many people who play, in steps, until a limit is passed. See multiplayer/README.md.
 *   npm run multiplayer:load -- --people 200 --step 60              starts a server of its own
 *   node load.js --to wss://example.org/rooms --people 500 --max 5000 --watch https://example.org/
 *   node load.js --add here.jsonl there.jsonl                       puts the lines of several places together
 * Stops by itself, or with Ctrl-C; the people leave, and their rooms end.
 */
import { execFileSync, fork, spawn, type ChildProcess } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { availableParallelism } from "node:os";
import { monitorEventLoopDelay } from "node:perf_hooks";
import { parseArgs } from "node:util";
import { Redis } from "ioredis";
import type { BotAnswer, BotAnswers, BotQuestion } from "../../lib/multiplayer/types";
import { Crowd, type Report } from "./crowd";

const OPTIONS = {
  to: { type: "string", multiple: true, default: [] as string[] },
  origin: { type: "string" },
  people: { type: "string", default: "80" }, // more in each step
  in: { type: "string", default: "2" }, // people in one room: 1, 2 or 4
  step: { type: "string", default: "60" }, // seconds
  arrive: { type: "string", default: "10" }, // seconds of a step in which they come
  max: { type: "string", default: "" }, // people; not set: one step
  workers: { type: "string", default: String(Math.max(1, Math.min(32, availableParallelism() >> 1))) },
  p99: { type: "string", default: "900" }, // ms from a tap to its answer
  failures: { type: "string", default: "1" }, // % of the people: no connection, no room, or disconnected
  watch: { type: "string", default: "" }, // an address that must stay well, asked every second
  "watch-ms": { type: "string", default: "1000" },
  line: { type: "string", default: "0" }, // MB/s that the line of this machine can do; stops at 80 % of it
  "client-ms": { type: "string", default: "50" }, // the event loop delay at which this program is the limit
  start: { type: "string", default: "" }, // a time like 2027-01-01T12:00:00Z, the same in several places
  name: { type: "string", default: "" }, // of this place, for the lines
  add: { type: "boolean", default: false },
  servers: { type: "string", default: "1" }, // of its own, without --to. Several need REDIS_URL
  event: { type: "string", default: "" }, // in the middle of the last step: stop, crash (the first server), redis, pause
  away: { type: "string", default: "5" }, // seconds without Redis; REDIS_CONTAINER says which container
} as const;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
type FromWorker = Report & { clientDelay: number };

// ---------------------------------------------------------------- a worker

function work(): void {
  const { to, origin } = JSON.parse(process.argv[3]);
  const crowd = new Crowd(to, origin);
  const delay = monitorEventLoopDelay({ resolution: 10 });
  delay.enable();
  const leave = () => void crowd.leave().then(() => process.exit(0));
  process.on("message", (m: { add?: [number, number, number]; report?: true; leave?: true }) => {
    if (m.add) void crowd.add(...m.add);
    if (m.report) {
      process.send!({ ...crowd.report(), clientDelay: delay.percentile(99) / 1e6 });
      delay.reset();
    }
    if (m.leave) leave();
  });
  process.on("disconnect", leave);
  // Ctrl-C reaches the workers too; the main process tells them what to do.
  process.on("SIGINT", () => {});
}

// ---------------------------------------------------------------- servers of its own

const ps = (what: string, { pid }: ChildProcess) => { try { return execFileSync("ps", ["-o", `${what}=`, "-p", String(pid)]).toString().trim(); } catch { return "0"; } };
const cpuSeconds = (child: ChildProcess) => ps("time", child).split(":").map(Number).reduce((a, part) => a * 60 + part, 0);
const memoryMB = (child: ChildProcess) => Math.round(Number(ps("rss", child)) / 1024);

/** In the place of the bots' server: everybody attacks. */
async function openBots() {
  const count = { requests: 0, battles: 0, most: 0, bytes: 0 };
  const answer = ({ state, bots, forMs }: BotQuestion): BotAnswer => ({
    actions: bots.flatMap((seat): BotAnswer["actions"] => state.stage === "max"
      ? ([1, 2, 3] as const).map((turn) => ({ seat, phase: state.maxPhase, turn, do: "maxAttack" }))
      : Array.from({ length: forMs / 500 }, (_, i) => ({ seat, t: state.t + i * 500, do: "fast" }))),
  });
  const server = createServer(async (request, response) => {
    let text = "";
    for await (const part of request) text += part;
    const { battles }: { battles: BotQuestion[] } = JSON.parse(text);
    count.requests++;
    count.battles += battles.length;
    count.most = Math.max(count.most, battles.length);
    count.bytes += text.length;
    response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ battles: battles.map(answer) } satisfies BotAnswers));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { address: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, count, close: () => server.close() };
}

async function openServers(count: number) {
  const bots = await openBots();
  const from = 20_000 + Math.floor(Math.random() * 20_000);
  const ports = Array.from({ length: count }, (_, i) => from + i);
  const servers = await Promise.all(ports.map(async (port) => {
    const server = spawn(process.execPath, [...(process.env.NODE_ARGS?.split(" ") ?? []), "multiplayer/server/dist/main.js"], {
      stdio: ["ignore", "pipe", "inherit"],
      env: {
        GAME_DATA: "multiplayer/test/game-data.json", MAX_ROOMS: "100000", MAX_CONNECTIONS: "100000", ...process.env, PORT: String(port),
        MAX_CONNECTIONS_PER_ADDRESS: "100000", MAX_ROOMS_PER_ADDRESS: "100000", BOT_API: process.env.BOT_API ?? bots.address,
      },
    });
    await new Promise((resolve) => server.stdout!.once("data", resolve));
    return server;
  }));
  const redis = process.env.REDIS_URL ? new Redis(process.env.REDIS_URL) : null;
  redis?.on("error", () => {});
  const look = async () => {
    const info = redis ? await redis.info() : "";
    const value = (key: string) => Number(new RegExp(`^${key}:([\\d.]+)`, "m").exec(info)?.[1] ?? 0);
    return {
      at: Date.now(), cpu: servers.map(cpuSeconds), questions: { ...bots.count },
      redis: { cpu: value("used_cpu_sys") + value("used_cpu_user"), in: value("total_net_input_bytes"), out: value("total_net_output_bytes"), commands: value("total_commands_processed"), memory: value("used_memory_rss") / 2 ** 20 },
    };
  };
  return {
    addresses: ports.map((port) => `ws://127.0.0.1:${port}/rooms`),
    look,
    /** What the servers have used since then. */
    async since(before: Awaited<ReturnType<typeof look>>) {
      const now = await look();
      const seconds = (now.at - before.at) / 1000;
      const rate = (key: "cpu" | "in" | "out" | "commands") => (now.redis[key] - before.redis[key]) / seconds;
      return {
        serverCpuPercent: now.cpu.map((cpu, i) => cpu < before.cpu[i] ? null : Math.round((100 * (cpu - before.cpu[i])) / seconds)), serverMB: servers.map(memoryMB),
        // Redis counts from its start.
        ...(redis && now.redis.commands >= before.redis.commands && { redisCpuPercent: +(100 * rate("cpu")).toFixed(1), redisMB: Math.round(now.redis.memory), redisInKBps: Math.round(rate("in") / 1000), redisOutKBps: Math.round(rate("out") / 1000), redisCommandsPerSecond: Math.round(rate("commands")) }),
        botRequestsPerSecond: +((now.questions.requests - before.questions.requests) / seconds).toFixed(1), botBattlesMost: now.questions.most, botKBPerSecond: Math.round((now.questions.bytes - before.questions.bytes) / seconds / 1000), botBattlesPerSecond: Math.round((now.questions.battles - before.questions.battles) / seconds),
        metrics: await Promise.all(ports.map((port) => fetch(`http://127.0.0.1:${port}/metrics`).then((r) => r.text(), () => ""))),
      };
    },
    async event(what: string, awayMs: number) {
      if (what === "stop" || what === "crash") servers[0].kill(what === "stop" ? "SIGTERM" : "SIGKILL");
      if (what !== "redis" && what !== "pause") return;
      const docker = (...words: string[]) => execFileSync("docker", [...words, process.env.REDIS_CONTAINER ?? ""]);
      if (what === "redis") docker("stop", "-t", "1"); else docker("pause");
      await wait(awayMs);
      docker(what === "redis" ? "start" : "unpause");
    },
    async close() {
      servers.forEach((s) => s.kill("SIGTERM"));
      redis?.disconnect();
      bots.close();
    },
  };
}

// ---------------------------------------------------------------- the steps

function share(sorted: number[], part: number): number {
  return Math.round(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * part))] ?? 0);
}
const spread = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return { p50: share(sorted, 0.5), p95: share(sorted, 0.95), p99: share(sorted, 0.99), max: share(sorted, 1) };
};

/** Upper ends in ms. Percentiles cannot be added up, counts can. */
const ENDS = [50, 100, 105, 110, 120, 135, 150, 175, 200, 250, 300, 400, 500, 750, 1000, 1500, 2000, 3000, 5000, Infinity];
function histogram(values: number[]): number[] {
  const counts = ENDS.map(() => 0);
  for (const v of values) counts[ENDS.findIndex((end) => v <= end)]++;
  return counts;
}

/** The lines of several places that have started at the same time. Percentiles are upper ends of ENDS. */
function addUp(files: string[]): void {
  const steps = new Map<number, any[]>();
  for (const file of files) for (const text of readFileSync(file, "utf8").split("\n")) {
    const line = text.startsWith("{") ? JSON.parse(text) : {};
    if (line.step) steps.set(line.step, [...(steps.get(line.step) ?? []), line]);
    else if (line.stopped) console.log(text);
  }
  for (const [step, lines] of [...steps].sort(([a], [b]) => a - b)) {
    const all: Record<string, unknown> = { step, places: lines.map((l) => l.name) };
    for (const key of SUMS) all[key] = +lines.reduce((a, l) => a + (l[key] ?? 0), 0).toFixed(2);
    const counts = ENDS.map((_, i) => lines.reduce((a, l) => a + l.answerCounts[i], 0));
    const total = counts.reduce((a, n) => a + n, 0);
    const upTo = (part: number) => { let n = 0; return ENDS[counts.findIndex((c) => (n += c) >= total * part)] ?? 0; };
    console.log(JSON.stringify({ ...all, answerMs: { p50: upTo(0.5), p95: upTo(0.95), p99: upTo(0.99), max: Math.max(...lines.map((l) => l.answerMs.max)) }, clientDelayMs: Math.max(...lines.map((l) => l.clientDelayMs)) }));
  }
}
const SUMS = ["people", "connected", "playing", "rooms", "failedConnects", "refused", "disconnects", "returned", "battles", "messagesPerSecond", "MBps", "lineInMBps", "lineOutMBps"];

async function main() {
  const { values, positionals } = parseArgs({ options: OPTIONS, allowPositionals: true });
  if (values.add) return addUp(positionals);
  const number = (key: Exclude<keyof typeof OPTIONS, "to">) => Number(values[key]);
  const perRoom = number("in"), perStep = number("people"), stepMs = number("step") * 1000, arriveMs = number("arrive") * 1000;
  const max = Number(values.max || perStep);
  if (![1, 2, 4].includes(perRoom) || ![perStep, stepMs, max, number("workers"), number("servers")].every((n) => n > 0) || arriveMs >= stepMs) throw new Error("These options do not fit together.");
  const own = values.to.length ? null : await openServers(number("servers"));
  const to = own?.addresses ?? values.to;
  const workers = Array.from({ length: Math.min(number("workers"), Math.ceil(perStep / perRoom)) }, () => fork(__filename, ["worker", JSON.stringify({ to, origin: values.origin })], { execArgv: process.execArgv }));
  const reports = () => Promise.all(workers.map((w) => new Promise<FromWorker>((resolve) => { w.once("message", resolve as any); w.send({ report: true }); })));

  let why = "", limit = "";
  /** The first reason counts: `what` is the limit that was reached. */
  const stop = (what: "line" | "client" | "server" | "watched address" | "person", reason: string) => { if (!why) [limit, why] = [what, reason]; };
  process.on("SIGINT", () => stop("person", "Ctrl-C"));
  process.on("SIGTERM", () => stop("person", "SIGTERM"));
  const watched: number[] = [];
  let bad = 0, busy = 0;
  const watch = values.watch ? setInterval(async () => {
    const at = Date.now();
    const well = await fetch(values.watch, { signal: AbortSignal.timeout(number("watch-ms")), cache: "no-store" }).then(async (r) => { await r.arrayBuffer(); return r.ok; }, () => false);
    watched.push(Date.now() - at);
    bad = well ? 0 : bad + 1;
    // One slow answer happens without us, too.
    if (bad >= 3) stop("watched address", `${values.watch} has been slow or has failed three times in a row`);
  }, 1000) : undefined;

  const at = values.start ? Date.parse(values.start) : Date.now();
  if (Number.isNaN(at)) throw new Error("--start is not a time.");
  while (!why && Date.now() < at) await wait(Math.min(200, at - Date.now()));
  let people = 0;
  for (let step = 1; !why && people < max; step++) {
    const rooms = Math.ceil(Math.min(perStep, max - people) / perRoom);
    people += rooms * perRoom;
    const last = people >= max;
    workers.forEach((w, i) => w.send({ add: [Math.floor((rooms + i) / workers.length), perRoom, arriveMs] }));
    const sum = { failedConnects: 0, refused: 0, disconnects: 0, returned: 0, messages: 0, bytes: 0, battles: 0, wireIn: 0, wireOut: 0 };
    const answers: number[] = [], errors: Record<string, number> = {};
    // Of each person the worst of the step.
    let behind: number[] = [], gaps: number[] = [], back: number[] = [], now: FromWorker[] = [], clientDelay = 0;
    // By the clock, so that several places stay together.
    const startedAt = at + (step - 1) * stepMs;
    let fromAt = startedAt, before = await own?.look(), happened = false;
    const take = async (counting: boolean) => {
      now = await reports();
      for (const r of now) {
        for (const key of Object.keys(sum) as (keyof typeof sum)[]) if (counting || key === "failedConnects" || key === "refused" || key === "disconnects") sum[key] += r[key];
        for (const [e, n] of Object.entries(r.errors)) errors[e] = (errors[e] ?? 0) + n;
        if (counting) for (const a of r.answers) answers.push(a);
      }
      if (!counting) return;
      const worst = (all: number[], key: "behind" | "gaps" | "back") => now.flatMap((r) => r[key]).map((v, i) => Math.max(v, all[i] ?? 0));
      [gaps, back] = [worst(gaps, "gaps"), worst(back, "back")];
      behind = now.flatMap((r) => r.behind).map((v, i) => v + (behind[i] ?? 0));
      clientDelay = Math.max(clientDelay, ...now.map((r) => r.clientDelay));
    };
    while (!why && Date.now() - startedAt < stepMs) {
      await wait(Math.min(2000, stepMs));
      const settled = Date.now() - startedAt >= arriveMs + 2000;
      await take(settled && fromAt > startedAt);
      if (settled && fromAt === startedAt) { fromAt = Date.now(); before = await own?.look(); continue; }
      if (last && values.event && !happened && Date.now() - startedAt >= arriveMs + (stepMs - arriveMs) / 3) { happened = true; void own?.event(values.event, number("away") * 1000); }
      if (happened) continue;
      // What is not the servers' fault comes first.
      const seconds = (Date.now() - fromAt) / 1000;
      const line = Math.max(sum.wireIn, sum.wireOut) / seconds / 1e6;
      if (number("line") && settled && line >= 0.8 * number("line")) stop("line", `line full: ${line.toFixed(1)} of ${values.line} MB/s`);
      const delay = Math.max(...now.map((r) => r.clientDelay)) - 10;
      busy = settled && delay > number("client-ms") ? busy + 1 : 0;
      if (busy >= 3) stop("client", `this program is too busy: its event loop waits ${Math.round(delay)} ms. Take more --workers or another machine`);
      const failures = (100 * (sum.failedConnects + sum.refused + sum.disconnects)) / people;
      if (failures > number("failures")) stop("server", `${failures.toFixed(1)} % failures`);
      const { p99 } = spread(answers);
      if (answers.length > 200 && p99 > number("p99")) stop("server", `p99 of the answers is ${p99} ms`);
    }
    const seconds = (Date.now() - fromAt) / 1000;
    const total = (key: "connected" | "playing") => now.reduce((a, r) => a + r[key], 0);
    const mb = (bytes: number) => +(bytes / seconds / 1e6).toFixed(3);
    const { metrics, ...used } = (own && before && (await own.since(before))) || { metrics: [] };
    console.log(JSON.stringify({
      step, name: values.name, at: new Date(startedAt).toISOString(), people, connected: total("connected"), playing: total("playing"), rooms: people / perRoom, ...sum, messages: undefined, bytes: undefined, wireIn: undefined, wireOut: undefined,
      answerMs: spread(answers), behindMs: spread(behind), withoutNewsMs: spread(gaps), ...(happened && { backInTheBattleMs: spread(back) }),
      messagesPerSecond: Math.round(sum.messages / seconds), MBps: mb(sum.bytes), lineInMBps: mb(sum.wireIn), lineOutMBps: mb(sum.wireOut),
      linePerPersonKBps: +(sum.wireIn / seconds / 1000 / people).toFixed(2), answerCounts: histogram(answers),
      ...(watch && { watchedMs: spread(watched.splice(0)) }), clientDelayMs: Math.round(clientDelay - 10), ...used, ...(Object.keys(errors).length && { errors }),
    }));
    if (process.env.SHOW_METRICS) console.log(metrics.join("\n"));
  }
  console.log(JSON.stringify({ stopped: limit || "max", name: values.name, why: why || "all steps are done" }));
  clearInterval(watch);
  await Promise.all(workers.map((w) => new Promise((resolve) => { w.once("exit", resolve); w.send({ leave: true }); })));
  await own?.close();
}

if (process.argv[2] === "worker") work();
else main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exit(1); });
