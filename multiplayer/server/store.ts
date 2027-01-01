/**
 * Where rooms live. One server at a time holds a room and steps its battle; the store says which one, keeps a copy
 * of the room in case that server stops, and carries messages between the servers.
 */
import type { Redis } from "ioredis";

export interface Store {
  /** A new room, held by `server`. False when the code is taken. */
  create(code: string, server: string, record: string, holdMs: number, keepMs: number): Promise<boolean>;
  /** Takes a room that nobody holds, or holds it longer. */
  hold(code: string, server: string, holdMs: number): Promise<boolean>;
  load(code: string): Promise<string | null>;
  /** Does nothing and answers false when another server holds the room. */
  save(code: string, server: string, record: string, keepMs: number): Promise<boolean>;
  /** Lets another server take the room. */
  release(code: string, server: string): Promise<void>;
  remove(code: string, server: string): Promise<void>;
  publish(channel: string, text: string): Promise<void>;
  subscribe(channel: string, listener: (text: string) => void): Promise<() => void>;
  close(): Promise<void>;
}

type Listeners = Map<string, Set<(text: string) => void>>;
const deliver = (listeners: Listeners, channel: string, text: string) => listeners.get(channel)?.forEach((listener) => listener(text));

/** For one server, or for several in one process in the tests. */
export class MemoryStore implements Store {
  private rooms = new Map<string, { record: string; until: number }>();
  private holders = new Map<string, { server: string; until: number }>();
  private listeners: Listeners = new Map();

  private holder(code: string): string | null {
    const held = this.holders.get(code);
    return held && held.until > Date.now() ? held.server : null;
  }
  private forget(): void {
    const now = Date.now();
    for (const [code, room] of this.rooms) if (room.until <= now) this.rooms.delete(code);
    for (const [code, held] of this.holders) if (held.until <= now) this.holders.delete(code);
  }
  async create(code: string, server: string, record: string, holdMs: number, keepMs: number) {
    this.forget();
    if (this.rooms.has(code)) return false;
    this.rooms.set(code, { record, until: Date.now() + keepMs });
    return this.hold(code, server, holdMs);
  }
  async hold(code: string, server: string, holdMs: number) {
    if ((this.holder(code) ?? server) !== server) return false;
    this.holders.set(code, { server, until: Date.now() + holdMs });
    return true;
  }
  async load(code: string) {
    const room = this.rooms.get(code);
    return room && room.until > Date.now() ? room.record : null;
  }
  async save(code: string, server: string, record: string, keepMs: number) {
    if (this.holder(code) !== server) return false;
    this.rooms.set(code, { record, until: Date.now() + keepMs });
    return true;
  }
  async release(code: string, server: string) {
    if (this.holder(code) === server) this.holders.delete(code);
  }
  async remove(code: string, server: string) {
    if (this.holder(code) !== server) return;
    this.rooms.delete(code);
    this.holders.delete(code);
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

const PREFIX = "max-room";
const HOLD = `local holder = redis.call('get', KEYS[1])
if holder and holder ~= ARGV[1] then return 0 end
redis.call('set', KEYS[1], ARGV[1], 'PX', ARGV[2])
return 1`;
const SAVE = `if redis.call('get', KEYS[1]) ~= ARGV[1] then return 0 end
redis.call('set', KEYS[2], ARGV[2], 'PX', ARGV[3])
return 1`;
const RELEASE = `if redis.call('get', KEYS[1]) == ARGV[1] then redis.call('del', KEYS[1]) end
return 1`;
const REMOVE = `if redis.call('get', KEYS[1]) == ARGV[1] then redis.call('del', KEYS[1], KEYS[2]) end
return 1`;

/** For several servers. Redis wants a connection of its own for listening. */
export class RedisStore implements Store {
  private listeners: Listeners = new Map();

  constructor(private readonly redis: Redis, private readonly listening: Redis = redis.duplicate()) {
    listening.on("message", (channel: string, text: string) => deliver(this.listeners, channel, text));
    for (const connection of [redis, listening]) connection.on("error", (error) => console.error("redis:", error.message));
  }
  private room = (code: string) => `${PREFIX}:{${code}}`;
  private holder = (code: string) => `${PREFIX}:{${code}}:server`;

  async create(code: string, server: string, record: string, holdMs: number, keepMs: number) {
    if ((await this.redis.set(this.room(code), record, "PX", keepMs, "NX")) !== "OK") return false;
    return this.hold(code, server, holdMs);
  }
  async hold(code: string, server: string, holdMs: number) {
    return (await this.redis.eval(HOLD, 1, this.holder(code), server, holdMs)) === 1;
  }
  async load(code: string) {
    return this.redis.get(this.room(code));
  }
  async save(code: string, server: string, record: string, keepMs: number) {
    return (await this.redis.eval(SAVE, 2, this.holder(code), this.room(code), server, record, keepMs)) === 1;
  }
  async release(code: string, server: string) {
    await this.redis.eval(RELEASE, 1, this.holder(code), server);
  }
  async remove(code: string, server: string) {
    await this.redis.eval(REMOVE, 2, this.holder(code), this.room(code), server);
  }
  async publish(channel: string, text: string) {
    await this.redis.publish(`${PREFIX}:${channel}`, text);
  }
  async subscribe(channel: string, listener: (text: string) => void) {
    const name = `${PREFIX}:${channel}`;
    const { first, stop } = listen(this.listeners, name, listener);
    if (first) await this.listening.subscribe(name);
    return () => {
      if (stop()) void this.listening.unsubscribe(name).catch(() => {});
    };
  }
  async close() {
    this.redis.disconnect();
    this.listening.disconnect();
  }
}
