/**
 * Room servers and people for the tests, with a clock that runs faster. With REDIS_URL the rooms are kept in that
 * Redis, otherwise in memory.
 */
import { connect, createServer, type AddressInfo, type Socket } from "node:net";
import { after } from "node:test";
import { Redis } from "ioredis";
import type { BattleSetup } from "../../lib/multiplayer/types";
import { RoomServer, type ServerOptions } from "../server/server";
import { MemoryStore, REDIS_OPTIONS, RedisStore, type Store } from "../server/store";
import { BLISSEY, data, EXCA, seat, setup, SNORLAX, TOXTRICITY } from "./battles";
import { Person } from "./people";

export const FAST = { stepEveryMs: 20, awayMs: 400, emptyMs: 1000, ask: null };
const { REDIS_URL } = process.env;
const servers: RoomServer[] = [];
const stores: Store[] = [];
const lines: Line[] = [];

/** The way from one server to the store, which can break. */
interface Line {
  store: Store;
  cut(): void;
  /** The connection stays, but no answer comes. */
  freeze(): void;
  mend(): void;
  close(): void;
}

const forwarded = ["alive", "create", "exists", "take", "keep", "handOver", "remove", "publish"] as const;
function memoryLine(shared: MemoryStore): Line {
  const store: any = { up: true, errors: 0, onChange: () => {}, close: async () => {} };
  for (const name of forwarded) store[name] = async (...words: any[]) => {
    if (!store.up) throw new Error("The store is away.");
    return (shared[name] as any)(...words);
  };
  store.subscribe = (channel: string, listener: (text: string) => void) => shared.subscribe(channel, (text) => { if (store.up) listener(text); });
  const turn = (up: boolean) => () => { store.up = up; store.onChange(up); };
  return { store, cut: turn(false), freeze: turn(false), mend: turn(true), close() {} };
}

/** Real Redis behind a proxy that can be cut. */
async function redisLine(url: string, prefix: string): Promise<Line> {
  const to = new URL(url);
  const open = new Set<Socket>();
  let way: "open" | "cut" | "frozen" = "open";
  const proxy = createServer((here) => {
    if (way === "cut") return here.destroy();
    const there = connect(Number(to.port || 6379), to.hostname);
    for (const [from, other] of [[here, there], [there, here]]) {
      open.add(from);
      from.on("data", (data) => { if (way === "open") other.write(data); });
      from.on("error", () => {});
      from.on("close", () => { open.delete(from); other.destroy(); });
    }
  });
  await new Promise<void>((resolve) => proxy.listen(0, "127.0.0.1", resolve));
  const end = () => open.forEach((socket) => socket.destroy());
  return {
    store: new RedisStore(new Redis((proxy.address() as AddressInfo).port, "127.0.0.1", { ...REDIS_OPTIONS, commandTimeout: 300 }), prefix),
    cut() { way = "cut"; end(); },
    freeze() { way = "frozen"; },
    // What was under way while it was frozen is lost.
    mend() { if (way === "frozen") end(); way = "open"; },
    close() { end(); proxy.close(); },
  };
}

/** As after a restart of the store: this room is not there any more. */
export async function forget({ shared, prefix }: { shared: MemoryStore; prefix: string }, code: string) {
  if (!REDIS_URL) return shared.empty();
  const redis = new Redis(REDIS_URL);
  await redis.del(`${prefix}:{${code}}`, `${prefix}:{${code}}:server`);
  redis.disconnect();
}
after(async () => {
  await Promise.all(servers.map((s) => s.close()));
  await Promise.all(stores.map((s) => s.close()));
  lines.forEach((l) => l.close());
});

/** `beside`: another server that shares the rooms. Each has a way to the store of its own. */
export async function open(options: Partial<ServerOptions> = {}, beside?: { shared: MemoryStore; prefix: string }) {
  const shared = beside?.shared ?? new MemoryStore();
  const prefix = beside?.prefix ?? `test-${Math.random().toString(36).slice(2)}`;
  const line = REDIS_URL ? await redisLine(REDIS_URL, prefix) : memoryLine(shared);
  const { store } = line;
  lines.push(line);
  stores.push(store);
  const server = new RoomServer(store, data, { port: 0, host: "127.0.0.1", careMs: 100, aliveMs: 400, goodbyeMs: 100, ...options, room: { ...FAST, ...options.room } });
  servers.push(server);
  const port = await server.listen();
  for (let i = 0; !store.up && i < 100; i++) await new Promise((resolve) => setTimeout(resolve, 20));
  return { server, port, store, shared, prefix, line };
}

export const TEAM = [EXCA, SNORLAX, BLISSEY];
export const lobby = (people: number, seats = 4): BattleSetup => setup(...TOXTRICITY, Array.from({ length: seats }, (_, i) => seat(TEAM, { bot: i >= people })));

export async function create(port: number, battle = lobby(2), name = "Ana", path = "") {
  const person = await Person.connect(port, undefined, undefined, path);
  person.send({ type: "create", setup: battle, name });
  await person.until("the room", (p) => p.room);
  return person;
}
export async function join(port: number, room: string, name: string) {
  const person = await Person.connect(port);
  person.send({ type: "join", room, name });
  await person.until("the seat", (p) => p.room || p.errors.length);
  return person;
}
export const ready = (...people: Person[]) => people.forEach((p) => p.send({ type: "ready", ready: true }));

/** Holds the screen, dodges what is announced for this seat, takes Max attack. */
export function plays(person: Person) {
  let held = false, dodged = -1, chosen = "";
  person.play = (p) => {
    const { state, room } = p;
    const own = state!.seats[room.you];
    if (!held && state!.stage === "fight") { held = true; p.tap({ do: "fast", hold: true }); }
    const { next } = state!.boss;
    if (next?.target === room.you && next.announcedAt !== dodged) { dodged = next.announcedAt; p.tap({ do: "dodge" }); }
    const { stage, maxPhase: phase, maxTurn: turn } = state!;
    if (stage === "max" && turn > 0 && chosen !== `${phase} ${turn}` && own.members.some((m) => !m.fainted)) {
      chosen = `${phase} ${turn}`;
      p.tap({ do: "maxAttack", phase, turn: turn as 1 | 2 | 3 });
    }
  };
  return person;
}
