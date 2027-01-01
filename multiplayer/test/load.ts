/**
 * Many rooms at the normal speed: what they cost the server and what they send.
 *   npx tsx multiplayer/test/load.ts [rooms] [people per room] [seconds]      REDIS_URL is used when it is set
 */
import { execFileSync, spawn } from "node:child_process";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import type { BotAnswer, BotQuestion } from "../../lib/multiplayer/types";
import { LOBBIES } from "./battles";
import { Person } from "./people";

const [rooms, people, seconds] = [20, 4, 60].map((value, i) => Number(process.argv[2 + i] ?? value));
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** In the place of the bots' server: everybody attacks. */
let questions = 0;
const bots = createServer(async (request, response) => {
  let text = "";
  for await (const part of request) text += part;
  const { state, bots: seats, forMs }: BotQuestion = JSON.parse(text);
  questions++;
  const actions = seats.flatMap((seat): BotAnswer["actions"] => state.stage === "max"
    ? ([1, 2, 3] as const).map((turn) => ({ seat, phase: state.maxPhase, turn, do: "maxAttack" }))
    : Array.from({ length: forMs / 500 }, (_, i) => ({ seat, t: state.t + i * 500, do: "fast" })));
  response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ actions }));
});

function cpuSeconds(pid: number): number {
  const parts = execFileSync("ps", ["-o", "time=", "-p", String(pid)]).toString().trim().split(":").map(Number);
  return parts.reduce((a, part) => a * 60 + part, 0);
}

async function main() {
  await new Promise<void>((resolve) => bots.listen(0, "127.0.0.1", resolve));
  const port = 20_000 + Math.floor(Math.random() * 20_000);
  const server = spawn(process.execPath, ["multiplayer/server/dist/main.js"], {
    stdio: ["ignore", "pipe", "inherit"],
    env: { ...process.env, PORT: String(port), GAME_DATA: "multiplayer/test/game-data.json", MAX_CONNECTIONS_PER_ADDRESS: "100000", MAX_ROOMS_PER_ADDRESS: "100000", BOT_API: `http://127.0.0.1:${(bots.address() as AddressInfo).port}` },
  });
  await new Promise((resolve) => server.stdout.once("data", resolve));
  const setup = LOBBIES["Gigantamax Inteleon, 4 players"];
  const all: Person[] = [];
  for (let r = 0; r < rooms; r++) {
    const first = await Person.connect(port);
    first.send({ type: "create", setup: { ...setup, seed: r + 1 }, name: "One" });
    await first.until("a room", (p) => p.room);
    const room = [first];
    while (room.length < people) {
      const person = await Person.connect(port);
      person.send({ type: "join", room: first.room.room, name: `Person ${room.length + 1}` });
      await person.until("a seat", (p) => p.room);
      room.push(person);
    }
    for (const person of room) {
      let phase = 0, dodged = -1, held = false;
      person.play = (p) => {
        const { stage, maxPhase, boss } = p.state!;
        if (!held && stage === "fight") { held = true; p.tap({ do: "fast", hold: true }); }
        if (boss.next?.target === p.room.you && boss.next.announcedAt !== dodged) { dodged = boss.next.announcedAt; p.tap({ do: "dodge" }); }
        if (stage === "max" && phase !== maxPhase) {
          phase = maxPhase;
          for (const turn of [1, 2, 3] as const) p.tap({ do: "maxAttack", phase, turn });
        }
      };
      person.send({ type: "ready", ready: true });
    }
    all.push(...room);
  }
  await wait(5000);
  const memory = () => Number(execFileSync("ps", ["-o", "rss=", "-p", String(server.pid)]).toString()) / 1024;
  const before = { cpu: cpuSeconds(server.pid!), bytes: all.map((p) => p.bytes), messages: all.map((p) => p.messages), t: all.map((p) => p.state!.t), at: Date.now(), questions };
  await wait(seconds * 1000);
  const passed = (Date.now() - before.at) / 1000;
  const health = await (await fetch(`http://127.0.0.1:${port}/health`)).json();
  const cpu = cpuSeconds(server.pid!) - before.cpu;
  const mean = (of: (p: Person, i: number) => number) => all.reduce((a, p, i) => a + of(p, i), 0) / all.length / passed;
  const late = all.map((p, i) => passed - (p.state!.t - before.t[i]) / 1000);
  console.log(JSON.stringify({
    rooms, people, seconds: Math.round(passed), store: process.env.REDIS_URL ? "Redis" : "memory", health,
    cpuPercentOfOneCore: +((100 * cpu) / passed).toFixed(1), memoryMB: Math.round(memory()),
    bytesPerSecondAndPerson: Math.round(mean((p, i) => p.bytes - before.bytes[i])), messagesPerSecondAndPerson: +mean((p, i) => p.messages - before.messages[i]).toFixed(1),
    wholeStateBytes: JSON.stringify(all[0].state).length, secondsBehind: +Math.max(...late).toFixed(1), botQuestionsPerRoomAndMinute: +((60 * (questions - before.questions)) / passed / rooms).toFixed(1),
    errors: all.flatMap((p) => p.errors),
  }, null, 1));
  all.forEach((p) => p.close());
  server.kill("SIGTERM");
  bots.close();
}
void main();
