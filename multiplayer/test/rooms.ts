/**
 * Room servers and people for the tests, with a clock that runs faster. With REDIS_URL the rooms are kept in that
 * Redis, otherwise in memory.
 */
import { after } from "node:test";
import { Redis } from "ioredis";
import type { BattleSetup } from "../../lib/multiplayer/types";
import { RoomServer, type ServerOptions } from "../server/server";
import { MemoryStore, RedisStore, type Store } from "../server/store";
import { BLISSEY, data, EXCA, seat, setup, SNORLAX, TOXTRICITY } from "./battles";
import { Person } from "./people";

export const FAST = { stepEveryMs: 4, awayMs: 400, emptyMs: 1000, ask: null };
const { REDIS_URL } = process.env;
const servers: RoomServer[] = [];
const stores: Store[] = [];
after(async () => {
  await Promise.all(servers.map((s) => s.close()));
  await Promise.all(stores.map((s) => s.close()));
});

/** `beside`: another server that shares the rooms. Each has a connection to Redis of its own. */
export async function open(options: Partial<ServerOptions> = {}, beside?: { store: Store }) {
  const store = REDIS_URL ? new RedisStore(new Redis(REDIS_URL)) : (beside?.store ?? new MemoryStore());
  stores.push(store);
  const server = new RoomServer(store, data, { port: 0, careMs: 50, holdMs: 250, ...options, room: { ...FAST, ...options.room } });
  servers.push(server);
  return { server, port: await server.listen(), store };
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
