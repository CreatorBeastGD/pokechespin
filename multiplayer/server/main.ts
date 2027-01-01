/** Starts the room server. See multiplayer/README.md for the settings. */
import { readFileSync } from "node:fs";
import { Redis } from "ioredis";
import { askServer } from "../../lib/multiplayer/bots";
import type { GameData } from "../../lib/multiplayer/engine";
import { PoGoAPI } from "../../lib/PoGoAPI";
import { RoomServer, SERVER_OPTIONS } from "./server";
import { MemoryStore, RedisStore } from "./store";

const DATA_EVERY_MS = 6 * 3600 * 1000;
const { GAME_DATA, REDIS_URL, BOT_API, ALLOWED_ORIGINS = "", TRUST_ADDRESS_HEADER = "" } = process.env;

/** A limit that cannot be read must not become no limit. */
function number(name: string, otherwise: number): number {
  const value = Number(process.env[name] || otherwise);
  if (!Number.isInteger(value) || value < 0) throw new Error(`${name} has to be a whole number.`);
  return value;
}

async function gameData(): Promise<GameData> {
  if (GAME_DATA) return JSON.parse(readFileSync(GAME_DATA, "utf8"));
  if (!process.env.NEXT_PUBLIC_POKEBATTLER_API || !process.env.NEXT_PUBLIC_API_URL) {
    throw new Error("Set NEXT_PUBLIC_POKEBATTLER_API and NEXT_PUBLIC_API_URL as for the website, or GAME_DATA to a file with the game data.");
  }
  const [pokemon, moves, types] = await Promise.all([PoGoAPI.getAllPokemonPB(), PoGoAPI.getAllMovesPB(), PoGoAPI.getTypes()]);
  return { pokemon, moves, types };
}

async function main() {
  const store = REDIS_URL ? new RedisStore(new Redis(REDIS_URL)) : new MemoryStore();
  const server = new RoomServer(store, await gameData(), {
    port: number("PORT", SERVER_OPTIONS.port),
    maxRooms: number("MAX_ROOMS", SERVER_OPTIONS.maxRooms),
    addressHeader: TRUST_ADDRESS_HEADER.trim(),
    maxConnectionsPerAddress: number("MAX_CONNECTIONS_PER_ADDRESS", SERVER_OPTIONS.maxConnectionsPerAddress),
    maxRoomsPerAddress: number("MAX_ROOMS_PER_ADDRESS", SERVER_OPTIONS.maxRoomsPerAddress),
    origins: ALLOWED_ORIGINS.split(",").map((origin) => origin.trim()).filter(Boolean),
    room: { ask: BOT_API === "none" ? null : askServer(BOT_API || undefined) },
  });
  console.log(`Rooms are open on port ${await server.listen()}, kept in ${REDIS_URL ? "Redis" : "memory"}.`);

  const reload = setInterval(() => {
    // Battles that are running keep the values they have started with.
    gameData().then((data) => { server.data = data; }, (error) => console.error("game data:", error.message));
  }, DATA_EVERY_MS);
  let stopping = false;
  const stop = async () => {
    if (stopping) return;
    stopping = true;
    clearInterval(reload);
    await server.close();
    await store.close();
    process.exit(0);
  };
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
