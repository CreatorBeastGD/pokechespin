/**
 * Where rooms live. One server at a time holds a room and steps its battle; the store says which one, keeps a copy
 * of the room in case that server stops, and carries messages between the servers.
 *
 * The store may be away for a while and come back empty. Then everything here fails at once instead of waiting, and
 * the servers put their rooms back when it is there again.
 */
import type { Redis, RedisOptions } from "ioredis";

export interface Store {
  /** False while the store cannot be reached. */
  readonly up: boolean;
  /** Called with false when the store is lost, also when it cannot be reached at the start, and with true when it is there. */
  onChange: (up: boolean) => void;
  /** Counted since the start, for the metrics. Null: this store cannot fail. */
  readonly errors: number | null;
  /** Says that this server is there. Without it for aliveMs, others may take its rooms. */
  alive(server: string, aliveMs: number): Promise<void>;
  /** A new room, held by `server`. False when the code is taken. */
  create(code: string, server: string, record: string, keepMs: number): Promise<boolean>;
  exists(code: string): Promise<boolean>;
  /** Takes a room that nobody holds, and answers what was saved. False: another server holds it. Null: there is no such room. */
  take(code: string, server: string): Promise<string | false | null>;
  /**
   * Saves a room that this server holds; without a record it only keeps the one that is there.
   * "lost": another server holds the room. "missing": nothing is there that could be kept.
   */
  keep(code: string, server: string, record: string | null, keepMs: number): Promise<"kept" | "lost" | "missing">;
  /** Saves the room for the last time and lets another server take it. */
  handOver(code: string, server: string, record: string, keepMs: number): Promise<void>;
  remove(code: string, server: string): Promise<void>;
  publish(channel: string, text: string): Promise<void>;
  /** Never fails: while the store is away the channel is only noted. */
  subscribe(channel: string, listener: (text: string) => void): Promise<() => void>;
  close(): Promise<void>;
}

type Listeners = Map<string, Set<(text: string) => void>>;
const deliver = (listeners: Listeners, channel: string, text: string) => listeners.get(channel)?.forEach((listener) => listener(text));

function listen(listeners: Listeners, channel: string, listener: (text: string) => void) {
  const all = listeners.get(channel) ?? new Set();
  const first = all.size === 0;
  listeners.set(channel, all.add(listener));
  const stop = () => {
    all.delete(listener);
    if (all.size || listeners.get(channel) !== all) return false;
    return listeners.delete(channel);
  };
  return { first, stop };
}

/** For one server, or for several in one process in the tests. */
export class MemoryStore implements Store {
  readonly up = true;
  readonly errors = null;
  onChange = () => {};
  private rooms = new Map<string, { record: string; until: number }>();
  private holders = new Map<string, string>();
  private servers = new Map<string, number>();
  private listeners: Listeners = new Map();

  private free(code: string, server: string): boolean {
    const holder = this.holders.get(code);
    return !holder || holder === server || (this.servers.get(holder) ?? 0) <= Date.now();
  }
  private forget(): void {
    const now = Date.now();
    for (const [code, room] of this.rooms) if (room.until <= now) this.drop(code);
  }
  private drop(code: string): void {
    this.rooms.delete(code);
    this.holders.delete(code);
  }
  /** As a Redis without a disk after a restart. */
  empty(): void {
    this.rooms.clear();
    this.holders.clear();
    this.servers.clear();
  }

  async alive(server: string, aliveMs: number) {
    this.servers.set(server, Date.now() + aliveMs);
  }
  async create(code: string, server: string, record: string, keepMs: number) {
    this.forget();
    if (this.rooms.has(code)) return false;
    this.rooms.set(code, { record, until: Date.now() + keepMs });
    this.holders.set(code, server);
    return true;
  }
  async exists(code: string) {
    this.forget();
    return this.rooms.has(code);
  }
  async take(code: string, server: string) {
    this.forget();
    const room = this.rooms.get(code);
    if (!room) return null;
    if (!this.free(code, server)) return false;
    this.holders.set(code, server);
    return room.record;
  }
  async keep(code: string, server: string, record: string | null, keepMs: number) {
    this.forget();
    if ((this.holders.get(code) ?? server) !== server) return "lost";
    const text = record ?? this.rooms.get(code)?.record;
    if (text === undefined) return "missing";
    this.rooms.set(code, { record: text, until: Date.now() + keepMs });
    this.holders.set(code, server);
    return "kept";
  }
  async handOver(code: string, server: string, record: string, keepMs: number) {
    if ((await this.keep(code, server, record, keepMs)) === "kept") this.holders.delete(code);
  }
  async remove(code: string, server: string) {
    if (this.holders.get(code) === server) this.drop(code);
  }
  async publish(channel: string, text: string) {
    // Later, as over a network: nobody is called back in the middle of his own work.
    queueMicrotask(() => deliver(this.listeners, channel, text));
  }
  async subscribe(channel: string, listener: (text: string) => void) {
    return listen(this.listeners, channel, listener).stop;
  }
  async close() {}
}

/** KEYS: the room, its holder. ARGV: the server, then what the script needs. */
const TAKE = `local record = redis.call('get', KEYS[1])
if not record then return 0 end
local holder = redis.call('get', KEYS[2])
if holder and holder ~= ARGV[1] and redis.call('exists', ARGV[2] .. holder) == 1 then return 1 end
redis.call('set', KEYS[2], ARGV[1], 'PX', redis.call('pttl', KEYS[1]))
return record`;
const KEEP = `local holder = redis.call('get', KEYS[2])
if holder and holder ~= ARGV[1] then return 1 end
if ARGV[3] ~= '' then
  redis.call('set', KEYS[1], ARGV[3], 'PX', ARGV[2])
elseif redis.call('pexpire', KEYS[1], ARGV[2]) == 0 then
  return 0
end
redis.call('set', KEYS[2], ARGV[1], 'PX', ARGV[2])
return 2`;
const HAND_OVER = `local holder = redis.call('get', KEYS[2])
if holder and holder ~= ARGV[1] then return 1 end
redis.call('set', KEYS[1], ARGV[3], 'PX', ARGV[2])
redis.call('del', KEYS[2])
return 2`;
const REMOVE = `if redis.call('get', KEYS[2]) == ARGV[1] then redis.call('del', KEYS[1], KEYS[2]) end
return 2`;
type Scripts = Record<"roomTake" | "roomKeep" | "roomHandOver" | "roomRemove", (...words: (string | number)[]) => Promise<number | string>>;

const LOOK_EVERY_MS = 1000;
/** Nothing waits for a Redis that is away, and nothing is sent twice. */
export const REDIS_OPTIONS: RedisOptions = {
  enableOfflineQueue: false, maxRetriesPerRequest: 0, autoResendUnfulfilledCommands: false, autoResubscribe: false,
  connectTimeout: 2000, commandTimeout: 2000, retryStrategy: (times) => Math.min(100 * times, 1000),
};

/** For several servers. Redis wants a connection of its own for listening. */
export class RedisStore implements Store {
  up = false;
  errors = 0;
  onChange: (up: boolean) => void = () => {};
  private listeners: Listeners = new Map();
  private readonly listening: Redis;
  private readonly scripts: Scripts;
  private readonly look: NodeJS.Timeout;
  private readonly ending = new Set<Redis>();
  private toldLost = false;
  private closed = false;

  /** `redis` has to be made with REDIS_OPTIONS. Servers with the same prefix share their rooms. */
  constructor(private readonly redis: Redis, private readonly prefix = "max-room") {
    for (const [name, lua] of Object.entries({ roomTake: TAKE, roomKeep: KEEP, roomHandOver: HAND_OVER, roomRemove: REMOVE })) redis.defineCommand(name, { numberOfKeys: 2, lua });
    this.scripts = redis as unknown as Scripts;
    this.listening = redis.duplicate();
    this.listening.on("message", (channel: string, text: string) => deliver(this.listeners, channel, text));
    for (const connection of [redis, this.listening]) {
      connection.on("error", (error) => this.lost(error.message));
      connection.on("close", () => {
        this.ending.delete(connection);
        this.lost("the connection is closed");
      });
      connection.on("ready", () => void this.found());
    }
    // A Redis that hangs is noticed only when something is asked.
    this.look = setInterval(() => {
      for (const connection of [redis, this.listening]) if (connection.status === "ready") this.run(connection, () => connection.ping()).catch(() => {});
    }, LOOK_EVERY_MS);
  }

  private lost(why: string): void {
    if (this.closed) return;
    const news = this.up || !this.toldLost;
    this.up = false;
    this.toldLost = true;
    if (!news) return;
    this.errors++;
    console.error("redis is away:", why);
    this.onChange(false);
  }
  private async found(): Promise<void> {
    const ready = () => !this.closed && this.redis.status === "ready" && this.listening.status === "ready";
    if (!ready()) return;
    try {
      if (this.listeners.size) await this.run(this.listening, () => this.listening.subscribe(...this.listeners.keys()));
    } catch {
      return;
    }
    if (!ready() || this.up) return;
    this.up = true;
    if (this.toldLost) console.log("redis is there again");
    this.onChange(true);
  }
  /** What fails or takes too long ends the connection, and with it all that still waits for an answer. */
  private async run<T>(connection: Redis, work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      if (!this.closed) {
        this.errors++;
        // Once, however many requests fail.
        if (connection.status === "ready" && !this.ending.has(connection)) {
          this.ending.add(connection);
          this.lost(error instanceof Error ? error.message : String(error));
          connection.disconnect(true);
        }
      }
      throw error;
    }
  }
  private ask<T>(work: () => Promise<T>): Promise<T> {
    return this.up ? this.run(this.redis, work) : Promise.reject(new Error("Redis is away."));
  }
  private room = (code: string) => `${this.prefix}:{${code}}`;
  private keys = (code: string) => [this.room(code), `${this.room(code)}:server`];

  async alive(server: string, aliveMs: number) {
    await this.ask(() => this.redis.set(`${this.prefix}:alive:${server}`, 1, "PX", aliveMs));
  }
  async create(code: string, server: string, record: string, keepMs: number) {
    if ((await this.ask(() => this.redis.set(this.room(code), record, "PX", keepMs, "NX"))) !== "OK") return false;
    return (await this.keep(code, server, null, keepMs)) === "kept";
  }
  async exists(code: string) {
    return (await this.ask(() => this.redis.exists(this.room(code)))) === 1;
  }
  async take(code: string, server: string) {
    const answer = await this.ask(() => this.scripts.roomTake(...this.keys(code), server, `${this.prefix}:alive:`));
    return typeof answer === "string" ? answer : answer === 1 ? false : null;
  }
  async keep(code: string, server: string, record: string | null, keepMs: number) {
    return (["missing", "lost", "kept"] as const)[Number(await this.ask(() => this.scripts.roomKeep(...this.keys(code), server, keepMs, record ?? "")))];
  }
  async handOver(code: string, server: string, record: string, keepMs: number) {
    await this.ask(() => this.scripts.roomHandOver(...this.keys(code), server, keepMs, record));
  }
  async remove(code: string, server: string) {
    await this.ask(() => this.scripts.roomRemove(...this.keys(code), server));
  }
  async publish(channel: string, text: string) {
    await this.ask(() => this.redis.publish(`${this.prefix}:${channel}`, text));
  }
  async subscribe(channel: string, listener: (text: string) => void) {
    const name = `${this.prefix}:${channel}`;
    const { first, stop } = listen(this.listeners, name, listener);
    // When this fails the connection is made again, and `found` subscribes to everything.
    if (first && this.listening.status === "ready") await this.run(this.listening, () => this.listening.subscribe(name)).catch(() => {});
    return () => {
      if (stop() && this.listening.status === "ready") this.listening.unsubscribe(name).catch(() => {});
    };
  }
  async close() {
    this.closed = true;
    clearInterval(this.look);
    this.redis.disconnect();
    this.listening.disconnect();
  }
}
