/**
 * The sockets, and which server holds which room. People of one room may be connected to different servers: messages
 * go through the store to the server that holds the room, and its answers come back the same way.
 */
import { createServer, type IncomingMessage, type Server as HttpServer } from "node:http";
import type { AddressInfo } from "node:net";
import { WebSocketServer, type WebSocket } from "ws";
import type { GameData } from "../../lib/multiplayer/engine";
import type { BattleSetup, ToRoom } from "../../lib/multiplayer/types";
import { addressOf, WrongCodes } from "./address";
import { cleanCode, mayConnect, newCode, newId } from "./input";
import { cleanSetup, Room, ROOM_OPTIONS, type RoomOptions } from "./room";
import type { Store } from "./store";

export interface ServerOptions {
  port: number;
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
  /** A connection that is in no room is closed after this time. */
  outsideMs: number;
  maxMessageBytes: number;
  messagesPerSecond: number;
  messagesAtOnce: number;
  /** Pages that may connect, see mayConnect. Empty: all. */
  origins: readonly string[];
  /** A room without news from its server is taken by another one. */
  holdMs: number;
  /** How often rooms are held, saved and looked after. */
  careMs: number;
}
export const SERVER_OPTIONS: ServerOptions = {
  port: 8787, room: {}, maxRooms: 200, maxConnections: 2000,
  addressHeader: "", maxConnectionsPerAddress: 20, maxRoomsPerAddress: 5, maxWrongCodesPerAddress: 20, wrongCodesMs: 600_000, outsideMs: 60_000,
  maxMessageBytes: 16 * 1024, messagesPerSecond: 20, messagesAtOnce: 40, origins: [], holdMs: 4000, careMs: 1000,
};
/** Without a message from a browser's server for so many rounds of care, the browser counts as gone. */
const SILENT_ROUNDS = 6;
const JOIN_ROUNDS = 10;
const WRONG_CODES = 5;
const PING_MS = 20_000;
/** A browser that does not read: bytes waiting for it. */
const MAX_WAITING_BYTES = 512 * 1024;
const IGNORED_MESSAGES = 200;
/** Closed for good: the page must not come back by itself. The reason, if there is one, is for the visitor. */
export const ENDED = 4000;

interface Client {
  id: string;
  socket: WebSocket;
  address: string;
  code: string | null;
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
/** `madeFrom`: only for a room that was made on this server. */
interface Held { room: Room; madeFrom: string | null; until: number; seen: Map<string, number>; stop: () => void }
interface Link { clients: Set<Client>; stop: () => void }
/** `end`: the room has ended, for everybody in it. */
type ToOthers = { to: string[]; text: string } | { end: string };
type ToHolder = { from: string; message: ToRoom } | { gone: string } | { here: string[] };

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
  private readonly taking = new Map<string, Promise<void>>();
  private readonly timers: NodeJS.Timeout[] = [];
  private readonly wrongCodes: WrongCodes;
  /** For whom a room is being made at this moment. */
  private readonly making: string[] = [];
  private caring = false;
  private closed = false;
  /** Bytes of all messages to browsers, for measuring. */
  sentBytes = 0;

  constructor(private readonly store: Store, public data: GameData, options: Partial<ServerOptions> = {}) {
    this.options = { ...SERVER_OPTIONS, ...options };
    this.roomOptions = { ...ROOM_OPTIONS, ...this.options.room };
    this.wrongCodes = new WrongCodes(this.options.maxWrongCodesPerAddress, this.options.wrongCodesMs);
    this.http = createServer((request, response) => {
      // Under any path, like the rooms: a proxy may send only a part of an address here.
      const health = /\/health\/?(\?|$)/.test(request.url ?? "");
      response.writeHead(health ? 200 : 404, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" });
      response.end(JSON.stringify(health ? this.health() : { error: "not found" }));
    });
    this.sockets = new WebSocketServer({
      server: this.http, maxPayload: this.options.maxMessageBytes, perMessageDeflate: false,
      verifyClient: ({ req }: { req: IncomingMessage }) => mayConnect(req.headers.origin, this.options.origins),
    });
    this.sockets.on("connection", (socket, request) => this.connected(socket, addressOf(request, this.options.addressHeader)));
    this.sockets.on("error", (error) => console.error("server:", error.message));
  }

  async listen(): Promise<number> {
    await new Promise<void>((resolve, reject) => this.http.once("error", reject).listen(this.options.port, resolve));
    this.timers.push(
      setInterval(() => this.tick(), Math.max(1, this.roomOptions.stepEveryMs / 4)),
      setInterval(() => void this.care(), this.options.careMs),
      setInterval(() => this.ping(), PING_MS),
    );
    return (this.http.address() as AddressInfo).port;
  }

  /** Gives its rooms to the other servers. */
  async close(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    this.timers.forEach(clearInterval);
    for (const [code, { room, stop }] of this.held) {
      stop();
      await this.store.save(code, this.name, room.record(), this.roomOptions.emptyMs).catch(() => {});
      await this.store.release(code, this.name).catch(() => {});
    }
    this.held.clear();
    for (const client of this.clients.values()) client.socket.close(1012);
    for (const link of this.links.values()) (await link).stop();
    this.sockets.close();
    await new Promise<void>((resolve) => {
      this.http.close(() => resolve());
      setTimeout(() => this.clients.forEach((client) => client.socket.terminate()), 500).unref();
    });
  }

  /** As if the machine had been switched off. For the tests. */
  async kill(): Promise<void> {
    this.closed = true;
    this.timers.forEach(clearInterval);
    for (const { stop } of this.held.values()) stop();
    for (const link of this.links.values()) (await link).stop();
    this.clients.forEach((client) => client.socket.terminate());
    this.sockets.close();
    await new Promise<void>((resolve) => this.http.close(() => resolve()));
  }

  health() {
    const rooms = [...this.held.values()].map((h) => h.room);
    const sum = (key: "asked" | "answered" | "failed") => rooms.reduce((a, r) => a + r.botCount[key], 0);
    return {
      ok: true, rooms: rooms.length, battles: rooms.filter((r) => r.playing).length, connections: this.clients.size,
      bots: { asked: sum("asked"), answered: sum("answered"), failed: sum("failed") },
    };
  }

  // -------------------------------------------------------------- browsers

  private connected(socket: WebSocket, address: string): void {
    socket.on("error", () => socket.terminate());
    if (this.clients.size >= this.options.maxConnections || this.closed) return socket.close(1013);
    const same = [...this.clients.values()].filter((c) => c.address === address).length;
    if (same >= this.options.maxConnectionsPerAddress) return socket.close(ENDED, "There are too many connections from your network.");
    const client: Client = {
      id: newId(), socket, address, code: null, outsideSince: Date.now(), joining: null, tokens: this.options.messagesAtOnce, filledAt: Date.now(),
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
        if (client.code) await this.toHolder(client.code, { from: client.id, message });
    }
  }

  private async create(client: Client, message: Extract<ToRoom, { type: "create" }>): Promise<void> {
    const mine = [...this.held].filter(([, held]) => held.madeFrom === client.address);
    if (mine.length + this.making.filter((address) => address === client.address).length >= this.options.maxRoomsPerAddress) {
      const abandoned = mine.find(([, held]) => held.room.abandoned);
      if (!abandoned) return this.toClient(client, problem("There are too many open rooms from your network. Please close one first."));
      this.end(abandoned[0]);
    }
    if (this.held.size + this.making.length >= this.options.maxRooms) return this.toClient(client, problem("All rooms are taken. Please try again later."));
    let setup;
    try {
      setup = cleanSetup(message.setup, this.data);
    } catch (error) {
      return this.toClient(client, problem(error instanceof Error ? error.message : "This battle cannot be played."));
    }
    this.making.push(client.address);
    try {
      await this.make(client, setup, message.name);
    } finally {
      this.making.splice(this.making.indexOf(client.address), 1);
    }
  }

  private async make(client: Client, setup: BattleSetup, name: string): Promise<void> {
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = newCode();
      const room = Room.open(code, setup, this.data, this.roomOptions, (to, text) => this.toBrowsers(code, to, text), Date.now());
      const asked = Date.now();
      if (!(await this.store.create(code, this.name, room.record(), this.options.holdMs, this.roomOptions.emptyMs))) continue;
      await this.host(code, room, asked, client.address);
      await this.link(client, code);
      return this.toHolder(code, { from: client.id, message: { type: "join", room: code, name } });
    }
    this.toClient(client, problem("No room could be opened. Please try again."));
  }

  private async enter(client: Client, code: string | null, message: ToRoom): Promise<void> {
    const now = Date.now();
    // Without a look whether the room exists, or guessing would go on.
    if (this.wrongCodes.tooMany(client.address, now)) return this.toClient(client, problem("Too many wrong codes from your network. Please try again in a few minutes."));
    if (!code || (!this.held.has(code) && (await this.store.load(code)) === null)) {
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
        if ("end" in message) this.allOut(code, message.end);
        else for (const id of message.to) this.arrived(id, message.text);
      }).then((stop) => ({ clients: new Set<Client>(), stop }));
      this.links.set(code, link);
    }
    (await link).clients.add(client);
  }

  private async unlink(client: Client, last: ToHolder | null): Promise<void> {
    const { code } = client;
    if (!code) return;
    client.code = null;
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
    if (!client.joining) return;
    if (isAnswer(text)) client.joining = null;
    else if (isProblem(text)) void this.unlink(client, null);
  }

  // -------------------------------------------------------------- between servers

  private toBrowsers(code: string, to: string[], text: string): void {
    const elsewhere = to.filter((id) => !this.clients.has(id));
    for (const id of to) this.arrived(id, text);
    if (elsewhere.length) this.store.publish(`out:${code}`, JSON.stringify({ to: elsewhere, text } satisfies ToOthers)).catch(() => {});
  }

  private async toHolder(code: string, message: ToHolder): Promise<void> {
    if (this.held.has(code)) this.takeIn(code, message);
    else await this.store.publish(`in:${code}`, JSON.stringify(message));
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

  private async host(code: string, room: Room, asked: number, madeFrom: string | null = null): Promise<void> {
    const stop = await this.store.subscribe(`in:${code}`, (text) => this.takeIn(code, JSON.parse(text)));
    const now = Date.now();
    this.held.set(code, { room, madeFrom, stop, until: asked + this.options.holdMs, seen: new Map(room.connections.map((id) => [id, now])) });
  }

  /** Holds the room if nobody else does. */
  private take(code: string): Promise<void> {
    if (this.held.has(code) || this.closed) return Promise.resolve();
    let taking = this.taking.get(code);
    if (!taking) {
      taking = (async () => {
        const asked = Date.now();
        if (!(await this.store.hold(code, this.name, this.options.holdMs))) return;
        const record = await this.store.load(code);
        if (record === null) return this.store.release(code, this.name);
        await this.host(code, Room.resume(code, record, this.data, this.roomOptions, (to, text) => this.toBrowsers(code, to, text), Date.now()), asked);
      })().finally(() => this.taking.delete(code));
      this.taking.set(code, taking);
    }
    return taking;
  }

  /** The room is over, for everybody and on every server. */
  private end(code: string): void {
    const reason = "Nobody has done anything in this room for a while. It is closed.";
    this.drop(code);
    void this.allOut(code, reason);
    this.store.publish(`out:${code}`, JSON.stringify({ end: reason } satisfies ToOthers)).catch(() => {});
    this.store.remove(code, this.name).catch(() => {});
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

  // -------------------------------------------------------------- what has to be done all the time

  private tick(): void {
    const now = Date.now();
    for (const [code, held] of this.held) {
      // Too long without word from the store: another server may have the room by now.
      if (now >= held.until) continue;
      try {
        if (held.room.tick(now)) continue;
      } catch (error) {
        console.error("room:", error instanceof Error ? error.message : error);
      }
      this.end(code);
    }
  }

  private async care(): Promise<void> {
    if (this.caring) return;
    this.caring = true;
    const now = Date.now();
    this.wrongCodes.forget(now);
    for (const client of this.clients.values()) {
      if (!client.code && now - client.outsideSince >= this.options.outsideMs) client.socket.close(ENDED);
    }
    await Promise.all([
      ...[...this.held].map(([code, held]) => this.careForRoom(code, held)),
      ...[...this.links].map(async ([code, link]) => this.careForLink(code, await link)),
    ].map((work) => work.catch((error) => console.error("store:", error instanceof Error ? error.message : error))));
    this.caring = false;
  }

  private async careForRoom(code: string, held: Held): Promise<void> {
    const asked = Date.now();
    if (!(await this.store.hold(code, this.name, this.options.holdMs))) return this.drop(code);
    held.until = asked + this.options.holdMs;
    for (const id of held.room.connections) {
      if (this.clients.has(id)) held.seen.set(id, asked);
      else if (asked - (held.seen.get(id) ?? 0) > SILENT_ROUNDS * this.options.careMs) held.room.gone(id, asked);
    }
    for (const [id, at] of held.seen) if (asked - at > 2 * SILENT_ROUNDS * this.options.careMs) held.seen.delete(id);
    if (!(await this.store.save(code, this.name, held.room.record(), this.roomOptions.emptyMs + 10 * this.options.holdMs))) this.drop(code);
  }

  private async careForLink(code: string, link: Link): Promise<void> {
    await this.take(code);
    if (!this.held.has(code)) await this.toHolder(code, { here: [...link.clients].map((c) => c.id) });
    for (const client of link.clients) {
      if (!client.joining) continue;
      if (++client.joining.rounds > JOIN_ROUNDS) {
        this.toClient(client, problem("The room does not answer. Please try again."));
        await this.unlink(client, { gone: client.id });
      } else if (client.joining.rounds > 1) {
        await this.toHolder(code, { from: client.id, message: client.joining.message });
      }
    }
  }
}

const leave = (client: Client): ToHolder => ({ from: client.id, message: { type: "leave" } });
