/**
 * The sockets, and which server holds which room. People of one room may be connected to different servers: messages
 * go through the store to the server that holds the room, and its answers come back the same way.
 *
 * While the store is away every server goes on with the rooms it holds, for the people who are connected to it.
 * Afterwards it saves them again, and the people of other servers are put back into their seats.
 */
import { createServer, type IncomingMessage, type Server as HttpServer } from "node:http";
import type { AddressInfo } from "node:net";
import { WebSocketServer, type WebSocket } from "ws";
import type { GameData } from "../../lib/multiplayer/engine";
import type { BattleSetup, ToRoom } from "../../lib/multiplayer/types";
import { addressOf, household, WrongCodes } from "./address";
import { cleanCode, mayConnect, newCode, newId } from "./input";
import { LoopDelay, prometheus } from "./metrics";
import { cleanSetup, Room, ROOM_OPTIONS, type RoomOptions } from "./room";
import type { Store } from "./store";

export interface ServerOptions {
  port: number;
  /** Empty: every address of this machine. */
  host: string;
  room: Partial<RoomOptions>;
  maxRooms: number;
  maxConnections: number;
  /** The header in which a trusted proxy writes the visitor's address. Empty: the address of the connection. */
  addressHeader: string;
  /** For each address. A family or a school shares one. */
  maxConnectionsPerAddress: number;
  maxRoomsPerAddress: number;
  /** Different codes without a room, from one address in wrongCodesMs. */
  maxWrongCodesPerAddress: number;
  wrongCodesMs: number;
  /** For these addresses the limits for each address do not count: our own tests. */
  unlimitedAddresses: readonly string[];
  /** A connection that is in no room is closed after this time. */
  outsideMs: number;
  maxMessageBytes: number;
  messagesPerSecond: number;
  messagesAtOnce: number;
  /** Pages that may connect, see mayConnect. Empty: all. */
  origins: readonly string[];
  /** The rooms of a server that has not been heard of for this long are taken by others. */
  aliveMs: number;
  /** How often a room is saved: a battle loses at most this much when its server crashes. */
  careMs: number;
  /** A server that is stopped sends its people to the others one after the other, in this time. */
  goodbyeMs: number;
}
export const SERVER_OPTIONS: ServerOptions = {
  port: 8787, host: "", room: {}, maxRooms: 200, maxConnections: 2000,
  addressHeader: "", maxConnectionsPerAddress: 20, maxRoomsPerAddress: 5, maxWrongCodesPerAddress: 20, wrongCodesMs: 600_000, unlimitedAddresses: [], outsideMs: 60_000,
  maxMessageBytes: 16 * 1024, messagesPerSecond: 20, messagesAtOnce: 40, origins: [], aliveMs: 3000, careMs: 2000, goodbyeMs: 3000,
};
/** Without a message from a browser's server for so many rounds of care, the browser counts as gone. */
const SILENT_ROUNDS = 3;
const JOIN_ROUNDS = 10;
/** Nobody holds the room, and no copy of it is left. */
const MISSING_ROUNDS = 3;
/** Rooms and links are looked after in portions, so that no step has to wait for all of them. */
const PORTIONS = 20;
/** How long a server that is stopped waits for a store that is away. */
const WAIT_FOR_STORE_MS = 10_000;
const WRONG_CODES = 5;
const PING_MS = 20_000;
/** A browser that does not read: bytes waiting for it. */
const MAX_WAITING_BYTES = 512 * 1024;
const IGNORED_MESSAGES = 200;
/** Closed for good: the page must not come back by itself. The reason, if there is one, is for the visitor. */
export const ENDED = 4000;
const LATER = "Rooms cannot be opened or joined at the moment. Please try again in a minute.";
const NOBODY_THERE = "Nobody has done anything in this room for a while. It is closed.";
const LOST = "This room is not there any more. Please open a new one.";

interface Client {
  id: string;
  socket: WebSocket;
  address: string;
  code: string | null;
  /** The seat in that room, to go back to it when servers have lost each other. */
  seatId: string | null;
  /** Since when it has been in no room. */
  outsideSince: number;
  /** The join that has not been answered yet. */
  joining: { message: ToRoom; rounds: number } | null;
  tokens: number;
  filledAt: number;
  ignored: number;
  wrongCodes: number;
  alive: boolean;
  /** Messages of one browser are handled one after the other. */
  work: Promise<void>;
}
/**
 * `madeFrom`: only for a room that was made on this server. `saved`: what the store has, null when that is not known.
 * `sure`: false when another server may have taken the room meanwhile.
 */
interface Held { room: Room; madeFrom: string | null; saved: string | null; sure: boolean; careAt: number; caring: boolean; seen: Map<string, number>; stop: () => void }
/** `heardAt`: when the server that holds the room has last said something. */
interface Link { clients: Set<Client>; stop: () => void; heardAt: number; careAt: number; missing: number; rounds: number }
/** `end`: the room has ended, for everybody in it. `take`: its server is stopped. Servers of two versions may talk: what is unknown is left alone. */
type ToOthers = { to: string[]; text: string } | { end: string } | { take: true };
type ToHolder = { from: string; message: ToRoom } | { gone: string } | { here: string[] };
/** What servers tell each other about themselves, and a room that one is asked to take. */
type ToServers = { server: string; free: number } | { server: string; take: string };

const problem = (message: string) => JSON.stringify({ type: "error", message });
const isAnswer = (text: string) => text.startsWith('{"type":"room"');
const isProblem = (text: string) => text.startsWith('{"type":"error"');

export class RoomServer {
  private readonly name = newId();
  private readonly options: ServerOptions;
  private readonly roomOptions: RoomOptions;
  private readonly http: HttpServer;
  private readonly sockets: WebSocketServer;
  private readonly clients = new Map<string, Client>();
  private readonly held = new Map<string, Held>();
  private readonly links = new Map<string, Promise<Link>>();
  private readonly taking = new Map<string, Promise<boolean>>();
  private readonly timers: NodeJS.Timeout[] = [];
  private readonly wrongCodes: WrongCodes;
  /** For whom a room is being made at this moment. */
  private readonly making: string[] = [];
  /** Rooms that another server has taken for somebody here, because this one was full. */
  private readonly madeElsewhere = new Map<string, { address: string; until: number }>();
  private readonly unlimited: Set<string | null>;
  /** Other servers, and how many more rooms they can hold. */
  private readonly others = new Map<string, { free: number; at: number }>();
  /** When the store has come back. Until all servers have found it again nobody takes the rooms of others. */
  private storeBackAt = -Infinity;
  /** Until then the others know that this server is there. */
  private aliveUntil = 0;
  private closed = false;
  private readonly delay = new LoopDelay();
  private readonly count = { roomsRefused: 0, full: 0, address: 0, page: 0, takenOver: 0, late: 0 };
  /** Bytes of all messages to browsers, for measuring. */
  sentBytes = 0;

  constructor(private readonly store: Store, public data: GameData, options: Partial<ServerOptions> = {}) {
    this.options = { ...SERVER_OPTIONS, ...options };
    this.roomOptions = { ...ROOM_OPTIONS, ...this.options.room };
    this.wrongCodes = new WrongCodes(this.options.maxWrongCodesPerAddress, this.options.wrongCodesMs);
    this.unlimited = new Set(this.options.unlimitedAddresses.map(household));
    this.unlimited.delete(null);
    store.onChange = (up) => this.storeChanged(up);
    this.http = createServer((request, response) => {
      // Only exactly here: the public address sends on what is under its own path, so that nobody outside sees it.
      if (request.url === "/metrics") return void response.writeHead(200, { "Content-Type": "text/plain; version=0.0.4" }).end(this.metrics());
      // Under any path, like the rooms: a proxy may send only a part of an address here.
      const health = /\/health\/?(\?|$)/.test(request.url ?? "");
      response.writeHead(health ? 200 : 404, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
      response.end(JSON.stringify(health ? this.health() : { error: "not found" }));
    });
    this.sockets = new WebSocketServer({
      server: this.http, maxPayload: this.options.maxMessageBytes, perMessageDeflate: false,
      verifyClient: ({ req }: { req: IncomingMessage }) => {
        const may = mayConnect(req.headers.origin, this.options.origins);
        if (!may) this.count.page++;
        return may;
      },
    });
    this.sockets.on("connection", (socket, request) => this.connected(socket, addressOf(request, this.options.addressHeader)));
    this.sockets.on("error", (error) => console.error("server:", error.message));
  }

  async listen(): Promise<number> {
    await new Promise<void>((resolve, reject) => this.http.once("error", reject).listen(this.options.port, this.options.host || undefined, resolve));
    this.timers.push(
      setInterval(() => this.tick(), Math.max(1, this.roomOptions.stepEveryMs / 20)),
      setInterval(() => this.care(), Math.max(1, this.options.careMs / 2 / PORTIONS)),
      setInterval(() => this.beat(), this.options.aliveMs / 6),
      setInterval(() => this.ping(), PING_MS),
    );
    this.stopHearing = await this.store.subscribe("servers", (text) => this.heard(JSON.parse(text)));
    this.beat();
    return (this.http.address() as AddressInfo).port;
  }
  private stopHearing = () => {};

  /** Gives its rooms to the other servers, one after the other: each battle stops only for a moment, and the browsers do not all come at once. */
  async close(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    const ended = new Promise<void>((resolve) => this.http.close(() => resolve()));
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    if (this.held.size) for (let waited = 0; !this.store.up && waited < WAIT_FOR_STORE_MS; waited += 100) await wait(100);

    const elsewhere = [...this.clients.values()].filter((c) => !c.code || !this.held.has(c.code));
    const goodbyes = [...[...this.held.keys()].map((code) => () => this.handOver(code)), ...elsewhere.map((client) => async () => client.socket.close(1012))];
    const pause = Math.min(50, this.options.goodbyeMs / Math.max(1, goodbyes.length));
    const startedAt = Date.now();
    await Promise.all(goodbyes.map(async (goodbye, i) => {
      await wait(Math.max(0, startedAt + i * pause - Date.now()));
      await goodbye();
    }));
    for (const client of this.clients.values()) client.socket.close(1012);
    await this.stopAll();
    await Promise.race([ended, wait(500)]);
    this.clients.forEach((client) => client.socket.terminate());
    await ended;
  }

  private async handOver(code: string): Promise<void> {
    const held = this.held.get(code);
    if (!held) return;
    this.drop(code);
    await this.store.handOver(code, this.name, held.room.record(), this.roomOptions.emptyMs).catch(() => {});
    this.toOthers(code, { take: true });
    for (const client of (await this.links.get(code))?.clients ?? []) client.socket.close(1012);
  }

  private async stopAll(): Promise<void> {
    this.timers.forEach(clearInterval);
    this.delay.stop();
    this.stopHearing();
    for (const { stop } of this.held.values()) stop();
    for (const link of this.links.values()) (await link).stop();
    this.sockets.close();
  }

  /** As if the machine had been switched off. For the tests. */
  async kill(): Promise<void> {
    this.closed = true;
    await this.stopAll();
    this.clients.forEach((client) => client.socket.terminate());
    await new Promise<void>((resolve) => this.http.close(() => resolve()));
  }

  health() {
    const rooms = [...this.held.values()].map((h) => h.room);
    const sum = (key: "asked" | "answered" | "failed") => rooms.reduce((a, r) => a + r.botCount[key], 0);
    return {
      ok: true, store: this.store.up, rooms: rooms.length, battles: rooms.filter((r) => r.playing).length, connections: this.clients.size,
      bots: { asked: sum("asked"), answered: sum("answered"), failed: sum("failed") },
    };
  }

  private metrics(): string {
    const { rooms, battles, connections } = this.health();
    const { roomsRefused, full, address, page, takenOver, late } = this.count;
    const { errors } = this.store;
    const bots = this.roomOptions.ask?.count ?? null;
    return prometheus([
      ["rooms", "gauge", "Rooms that this server holds.", rooms],
      ["max_rooms", "gauge", "Rooms that it can hold.", this.options.maxRooms],
      ["battles", "gauge", "Battles that are going on in them.", battles],
      ["people", "gauge", "People connected to this server.", connections],
      ["rooms_refused_total", "counter", "Rooms that could not be made because all servers were full.", roomsRefused],
      ["connections_refused_total", "counter", "Connections refused because of a limit: the whole server, one address, or a page that may not connect.", { full, address, page }],
      ["redis_up", "gauge", "1 while Redis can be reached.", errors === null ? null : Number(this.store.up)],
      ["redis_errors_total", "counter", "Losses of Redis, and requests that failed.", errors],
      ["battles_taken_over_total", "counter", "Battles that came from another server.", takenOver],
      ["event_loop_delay_p99_seconds", "gauge", "How long work had to wait for its turn, in the last minute.", +this.delay.p99Seconds.toFixed(4)],
      ["steps_late_total", "counter", "Steps of battles that came 100 ms or more too late.", late],
      ["bot_requests_total", "counter", "Requests to the server of the bots, each for many battles.", bots && bots.requests],
      ["bot_requests_failed_total", "counter", "Those without a usable answer within a second.", bots && bots.failed],
    ]);
  }

  // -------------------------------------------------------------- browsers

  private connected(socket: WebSocket, address: string): void {
    socket.on("error", () => socket.terminate());
    if (this.closed) return socket.close(1012);
    if (this.clients.size >= this.options.maxConnections) {
      this.count.full++;
      return socket.close(1013);
    }
    if (!this.unlimited.has(address) && [...this.clients.values()].filter((c) => c.address === address).length >= this.options.maxConnectionsPerAddress) {
      this.count.address++;
      return socket.close(ENDED, "There are too many connections from your network.");
    }
    const client: Client = {
      id: newId(), socket, address, code: null, seatId: null, outsideSince: Date.now(), joining: null, tokens: this.options.messagesAtOnce, filledAt: Date.now(),
      ignored: 0, wrongCodes: 0, alive: true, work: Promise.resolve(),
    };
    this.clients.set(client.id, client);
    socket.on("pong", () => { client.alive = true; });
    socket.on("close", () => {
      this.clients.delete(client.id);
      client.work = client.work.then(() => this.unlink(client, { gone: client.id })).catch(() => {});
    });
    socket.on("message", (bytes, binary) => {
      if (!this.mayTalk(client)) return;
      let message: ToRoom;
      try {
        message = JSON.parse(binary ? "" : String(bytes));
      } catch {
        return this.toClient(client, problem("This message cannot be read."));
      }
      if (typeof message !== "object" || message === null) return;
      client.work = client.work.then(() => this.received(client, message)).catch((error) => {
        console.error("message:", error instanceof Error ? error.message : error);
        this.toClient(client, problem("Something went wrong. Please try again."));
      });
    });
  }

  private mayTalk(client: Client): boolean {
    const now = Date.now();
    const { messagesAtOnce, messagesPerSecond } = this.options;
    client.tokens = Math.min(messagesAtOnce, client.tokens + ((now - client.filledAt) / 1000) * messagesPerSecond);
    client.filledAt = now;
    if (client.tokens >= 1) {
      client.tokens--;
      client.ignored = 0;
      return true;
    }
    client.ignored++;
    if (client.ignored === 1) this.toClient(client, problem("Too many messages. Some were ignored."));
    if (client.ignored > IGNORED_MESSAGES) client.socket.close(1008);
    return false;
  }

  private toClient(client: Client, text: string): void {
    if (client.socket.readyState !== 1) return;
    if (client.socket.bufferedAmount > MAX_WAITING_BYTES) return client.socket.terminate();
    this.sentBytes += Buffer.byteLength(text);
    client.socket.send(text);
  }

  private ping(): void {
    for (const client of this.clients.values()) {
      if (!client.alive) {
        client.socket.terminate();
        continue;
      }
      client.alive = false;
      client.socket.ping();
    }
  }

  private async received(client: Client, message: ToRoom): Promise<void> {
    if (!this.clients.has(client.id)) return;
    switch (message.type) {
      case "create":
        await this.unlink(client, leave(client));
        return this.create(client, message);
      case "join":
      case "rejoin": {
        const code = cleanCode(message.room);
        if (client.code === code && code) return this.toHolder(code, { from: client.id, message });
        await this.unlink(client, leave(client));
        return this.enter(client, code, message);
      }
      case "leave":
        return this.unlink(client, leave(client));
      case "team":
      case "ready":
      case "action":
      case "again":
        if (!client.code) return;
        if (message.type !== "action" && !this.store.up && !this.held.has(client.code)) return this.toClient(client, problem("This is not possible at the moment. Please try again in a minute."));
        await this.toHolder(client.code, { from: client.id, message });
    }
  }

  private async create(client: Client, message: Extract<ToRoom, { type: "create" }>): Promise<void> {
    if (!this.store.up) return this.toClient(client, problem(LATER));
    const { address } = client;
    const mine = [...this.held].filter(([, held]) => held.madeFrom === address);
    const elsewhere = [...this.madeElsewhere.values()].filter((made) => made.address === address).length;
    if (!this.unlimited.has(address) && mine.length + elsewhere + this.making.filter((a) => a === address).length >= this.options.maxRoomsPerAddress) {
      const abandoned = mine.find(([, held]) => held.room.abandoned);
      if (!abandoned) return this.toClient(client, problem("There are too many open rooms from your network. Please close one first."));
      this.end(abandoned[0], NOBODY_THERE);
    }
    const holder = this.held.size + this.making.length < this.options.maxRooms ? this.name : this.withSpace();
    if (!holder) {
      this.count.roomsRefused++;
      return this.toClient(client, problem("All rooms are taken. Please try again later."));
    }
    let setup;
    try {
      setup = cleanSetup(message.setup, this.data);
    } catch (error) {
      return this.toClient(client, problem(error instanceof Error ? error.message : "This battle cannot be played."));
    }
    this.making.push(client.address);
    try {
      await this.make(client, setup, message.name, holder);
    } finally {
      this.making.splice(this.making.indexOf(client.address), 1);
    }
  }

  /** Another server that can hold one more room. */
  private withSpace(): string | null {
    const now = Date.now();
    const [best] = [...this.others].filter(([, o]) => o.free > 0 && now - o.at < this.options.aliveMs).sort(([, a], [, b]) => b.free - a.free);
    if (!best) return null;
    best[1].free--;
    return best[0];
  }

  private async make(client: Client, setup: BattleSetup, name: string, holder: string): Promise<void> {
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = newCode();
      const room = Room.open(code, setup, this.data, this.roomOptions, (to, text) => this.toBrowsers(code, to, text), Date.now());
      const record = room.record();
      if (!(await this.store.create(code, holder, record, this.keepMs))) continue;
      const message: ToRoom = { type: "join", room: code, name };
      if (holder === this.name) {
        await this.host(code, () => room, record, client.address);
      } else {
        // If the other one ends before it has taken the room, this server takes it: see careForLink.
        this.madeElsewhere.set(code, { address: client.address, until: Date.now() + this.roomOptions.emptyMs });
        await this.store.publish("servers", JSON.stringify({ server: holder, take: code } satisfies ToServers));
        client.joining = { message, rounds: 0 };
      }
      await this.link(client, code);
      return this.toHolder(code, { from: client.id, message });
    }
    this.toClient(client, problem("No room could be opened. Please try again."));
  }

  private async enter(client: Client, code: string | null, message: ToRoom): Promise<void> {
    const now = Date.now();
    // Without a look whether the room exists, or guessing would go on.
    if (this.wrongCodes.tooMany(client.address, now)) return this.toClient(client, problem("Too many wrong codes from your network. Please try again in a few minutes."));
    const here = code !== null && this.held.has(code);
    const there = code !== null && !here && this.store.up && (await this.store.exists(code).catch(() => false));
    if (code && !here && !there && !this.settled) {
      // Its server may only not have found the store again. A page comes back by itself, a person has to be told.
      if (message.type === "rejoin") return client.socket.close(1013);
      return this.toClient(client, problem(LATER));
    }
    if (!code || (!here && !there)) {
      this.toClient(client, problem("There is no such room. It may have ended."));
      if (code) this.wrongCodes.add(client.address, code, now);
      if (++client.wrongCodes >= WRONG_CODES) client.socket.close(1008);
      return;
    }
    await this.link(client, code);
    client.joining = { message, rounds: 0 };
    await this.take(code);
    await this.toHolder(code, { from: client.id, message });
  }

  private async link(client: Client, code: string): Promise<void> {
    client.code = code;
    let link = this.links.get(code);
    if (!link) {
      link = this.store.subscribe(`out:${code}`, (text) => {
        const message = JSON.parse(text) as ToOthers;
        void this.links.get(code)?.then((l) => { l.heardAt = Date.now(); });
        if ("end" in message) void this.allOut(code, message.end);
        else if ("take" in message) this.take(code, true).catch(() => {});
        else if ("to" in message) for (const id of message.to) this.arrived(id, message.text);
      }).then((stop) => ({ clients: new Set<Client>(), stop, heardAt: 0, careAt: Date.now() + this.options.careMs / 2, missing: 0, rounds: 0 }));
      this.links.set(code, link);
    }
    (await link).clients.add(client);
  }

  private async unlink(client: Client, last: ToHolder | null): Promise<void> {
    const { code } = client;
    if (!code) return;
    client.code = client.seatId = null;
    client.outsideSince = Date.now();
    client.joining = null;
    if (last) await this.toHolder(code, last);
    const link = await this.links.get(code);
    link?.clients.delete(client);
    if (link && !link.clients.size) {
      this.links.delete(code);
      link.stop();
    }
  }

  /** From the holder of the room to one browser of this server. */
  private arrived(id: string, text: string): void {
    const client = this.clients.get(id);
    if (!client) return;
    this.toClient(client, text);
    if (isAnswer(text)) client.seatId = /"seatId":"([^"]+)"/.exec(text)?.[1] ?? null;
    if (!client.joining) return;
    if (isAnswer(text)) client.joining = null;
    else if (isProblem(text)) void this.unlink(client, null);
  }

  // -------------------------------------------------------------- between servers

  private toBrowsers(code: string, to: string[], text: string): void {
    const elsewhere = to.filter((id) => !this.clients.has(id));
    for (const id of to) this.arrived(id, text);
    if (elsewhere.length) this.toOthers(code, { to: elsewhere, text });
  }
  private toOthers(code: string, message: ToOthers): void {
    if (this.store.up) this.store.publish(`out:${code}`, JSON.stringify(message)).catch(() => {});
  }

  private async toHolder(code: string, message: ToHolder): Promise<void> {
    if (this.held.has(code)) this.takeIn(code, message);
    else if (this.store.up) await this.store.publish(`in:${code}`, JSON.stringify(message)).catch(() => {});
  }

  private takeIn(code: string, message: ToHolder): void {
    const held = this.held.get(code);
    if (!held) return;
    const now = Date.now();
    if ("here" in message) {
      for (const id of message.here) held.seen.set(id, now);
    } else if ("gone" in message) {
      held.room.gone(message.gone, now);
    } else {
      held.seen.set(message.from, now);
      try {
        held.room.handle(message.from, message.message, now);
      } catch (error) {
        this.toBrowsers(code, [message.from], problem(error instanceof Error ? error.message : "This is not possible."));
      }
    }
  }

  private get keepMs(): number {
    return this.roomOptions.emptyMs + 10 * this.options.careMs;
  }

  /** `open` may already send messages: the answers to them must find the room. */
  private async host(code: string, open: () => Room, saved: string | null, madeFrom: string | null = null): Promise<void> {
    const stop = await this.store.subscribe(`in:${code}`, (text) => this.takeIn(code, JSON.parse(text)));
    const now = Date.now();
    let room: Room;
    try {
      room = open();
    } catch (error) {
      stop();
      throw error;
    }
    const careAt = now + Math.random() * this.options.careMs;
    this.held.set(code, { room, madeFrom, saved, sure: true, careAt, caring: false, stop, seen: new Map(room.connections.map((id) => [id, now])) });
  }

  /** Long enough after trouble with the store that every server has said again which rooms it holds. */
  private get settled(): boolean {
    return this.store.up && Date.now() - this.storeBackAt > 1.5 * this.options.aliveMs;
  }

  /** Holds the room if nobody else does. `given`: its server has just given it away. False: there is no such room. */
  private async take(code: string, given = false): Promise<boolean> {
    if (this.held.has(code) || this.closed || !(given ? this.store.up : this.settled)) return true;
    let taking = this.taking.get(code);
    if (!taking) {
      taking = this.takeNow(code).finally(() => this.taking.delete(code));
      this.taking.set(code, taking);
    }
    return taking;
  }

  private async takeNow(code: string): Promise<boolean> {
    const record = await this.store.take(code, this.name);
    if (typeof record !== "string") return record === false;
    try {
      await this.host(code, () => Room.resume(code, record, this.data, this.roomOptions, (to, text) => this.toBrowsers(code, to, text), Date.now()), record);
      if (this.held.get(code)?.room.playing) this.count.takenOver++;
    } catch (error) {
      console.error("room:", error instanceof Error ? error.message : error);
      this.end(code, "The server has been updated, and this room cannot go on. Please open a new one.");
    }
    return true;
  }

  /** The room is over, for everybody and on every server. */
  private end(code: string, reason: string): void {
    this.drop(code);
    void this.allOut(code, reason);
    this.toOthers(code, { end: reason });
    if (this.store.up) this.store.remove(code, this.name).catch(() => {});
  }

  private async allOut(code: string, reason: string): Promise<void> {
    for (const client of [...((await this.links.get(code))?.clients ?? [])]) {
      client.socket.close(ENDED, reason);
      await this.unlink(client, null);
    }
  }

  /** This server does not hold the room any more. */
  private drop(code: string): void {
    this.held.get(code)?.stop();
    this.held.delete(code);
  }

  /** Another server has taken the room meanwhile. It does not know where the people here are. */
  private async lost(code: string): Promise<void> {
    this.drop(code);
    for (const client of (await this.links.get(code))?.clients ?? []) await this.sitAgain(client);
  }
  private async sitAgain(client: Client): Promise<void> {
    const { code, seatId } = client;
    if (!code || !seatId || client.joining) return;
    client.joining = { message: { type: "rejoin", room: code, seatId }, rounds: 0 };
    await this.toHolder(code, { from: client.id, message: client.joining.message });
  }

  // -------------------------------------------------------------- other servers, and the store

  private beat(): void {
    const now = Date.now();
    for (const [code, { until }] of this.madeElsewhere) if (until <= now) this.madeElsewhere.delete(code);
    for (const [name, { at }] of this.others) if (now - at > this.options.aliveMs) this.others.delete(name);
    this.wrongCodes.forget(now);
    for (const client of this.clients.values()) {
      if (!client.code && now - client.outsideSince >= this.options.outsideMs) client.socket.close(ENDED);
    }
    if (!this.store.up) return;
    this.store.alive(this.name, this.options.aliveMs).then(() => {
      // Too late: others may have thought that this server is gone.
      if (this.aliveUntil && Date.now() > this.aliveUntil) this.checkRooms();
      this.aliveUntil = now + this.options.aliveMs;
    }).catch(() => {});
    const free = this.closed ? 0 : this.options.maxRooms - this.held.size;
    this.store.publish("servers", JSON.stringify({ server: this.name, free } satisfies ToServers)).catch(() => {});
  }

  private heard(message: ToServers): void {
    if ("take" in message) {
      if (message.server === this.name) this.take(message.take, true).catch(() => {});
    } else if (message.server !== this.name && typeof message.free === "number") {
      this.others.set(message.server, { free: message.free, at: Date.now() });
    }
  }

  private storeChanged(up: boolean): void {
    if (!up) {
      this.storeBackAt = Infinity;
      return;
    }
    if (this.storeBackAt !== Infinity) return this.beat();
    this.storeBackAt = Date.now();
    this.beat();
    // What the servers have told each other meanwhile is lost.
    this.checkRooms();
    for (const client of this.clients.values()) if (client.code && !this.held.has(client.code)) void this.sitAgain(client);
  }

  /** Saves all rooms again, those first that are not sure. */
  private checkRooms(): void {
    for (const held of this.held.values()) Object.assign(held, { sure: false, saved: null, careAt: 0 });
  }

  // -------------------------------------------------------------- what has to be done all the time

  private tick(): void {
    const now = Date.now();
    const { up } = this.store;
    for (const [code, held] of this.held) {
      // Another server may have the room. Without the store nobody can say so, and the battle goes on.
      if (up && (!held.sure || now > this.aliveUntil)) continue;
      const { room } = held;
      try {
        const goesOn = room.tick(now, !up);
        this.count.late += room.late;
        room.late = 0;
        if (goesOn) continue;
      } catch (error) {
        console.error("room:", error instanceof Error ? error.message : error);
      }
      this.end(code, NOBODY_THERE);
    }
  }

  private care(): void {
    const now = Date.now();
    const { careMs } = this.options;
    let most = Math.ceil(Math.max(50, this.held.size / PORTIONS * 2));
    for (const [code, held] of this.held) {
      if (now < held.careAt || held.caring) continue;
      if (!most--) break;
      held.careAt = now + careMs;
      held.caring = true;
      this.careForRoom(code, held, now).catch(() => {}).finally(() => { held.caring = false; });
    }
    for (const [code, link] of this.links) void link.then((l) => {
      if (now < l.careAt) return;
      l.careAt = now + careMs / 2;
      return this.careForLink(code, l, now);
    }).catch(() => {});
  }

  private async careForRoom(code: string, held: Held, now: number): Promise<void> {
    const { room, seen } = held;
    for (const id of room.connections) {
      if (this.clients.has(id)) seen.set(id, now);
      else if (now - (seen.get(id) ?? 0) > SILENT_ROUNDS * this.options.careMs) room.gone(id, now);
    }
    for (const [id, at] of seen) if (now - at > 2 * SILENT_ROUNDS * this.options.careMs) seen.delete(id);
    if (!this.store.up) return;
    const record = room.record();
    const answer = await this.store.keep(code, this.name, record === held.saved ? null : record, this.keepMs);
    if (this.held.get(code) !== held) return;
    if (answer === "lost") return this.lost(code);
    if (answer === "missing") return void Object.assign(held, { saved: null, careAt: 0 });
    held.saved = record;
    if (held.sure) return;
    held.sure = true;
    room.tellAgain(room.connections.filter((id) => !this.clients.has(id)));
  }

  private async careForLink(code: string, link: Link, now: number): Promise<void> {
    if (!this.store.up || this.held.has(code)) return;
    // The server of a battle says something every second.
    if (now - link.heardAt > this.options.careMs * 0.75) {
      link.missing = (await this.take(code)) ? 0 : link.missing + 1;
      if (link.missing >= MISSING_ROUNDS) return this.allOut(code, LOST);
    }
    if (!this.held.has(code) && link.rounds++ % 2 === 0) await this.toHolder(code, { here: [...link.clients].map((c) => c.id) });
    for (const client of link.clients) {
      if (!client.joining) continue;
      // Before that the room's server may still be on its way back.
      if (this.settled) client.joining.rounds++;
      if (client.joining.rounds > JOIN_ROUNDS) {
        this.toClient(client, problem("The room does not answer. Please try again."));
        await this.unlink(client, { gone: client.id });
      } else if (client.joining.rounds !== 1) {
        await this.toHolder(code, { from: client.id, message: client.joining.message });
      }
    }
  }
}

const leave = (client: Client): ToHolder => ({ from: client.id, message: { type: "leave" } });
