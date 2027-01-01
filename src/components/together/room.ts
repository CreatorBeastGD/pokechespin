/**
 * The connection to one room. It comes back by itself after a break: it opens a new connection and
 * goes back to its seat. The seat id is kept for this tab, so that also loading the page again leads back.
 */
import type { Action, BattleEvent, BattleSetup, BattleState, Change, FromRoom, TeamMember, ToRoom } from "../../../lib/multiplayer/types";

/** Where the rooms are. Without an address there are no rooms, and nothing on the site leads here. */
export const ROOM_SERVER = process.env.NEXT_PUBLIC_ROOM_SERVER ?? "";

export type Room = { room: string; you: number; setup: BattleSetup; ready: boolean[]; playing: boolean };

/** "ended": there is no way back into the room, for example because it is closed or the battle was opened elsewhere. */
export type Link = "connecting" | "open" | "broken" | "ended";

export type Listener = {
  onLink: (link: Link) => void;
  onRoom: (room: Room) => void;
  /** The whole battle: at its start and after every new connection. */
  onState: (state: BattleState, events: BattleEvent[], ackOf: number | undefined) => void;
  onChange: (change: Change<BattleState>, events: BattleEvent[], ackOf: number | undefined) => void;
  onError: (message: string) => void;
};

/** How to get into the room. With a seat id it is tried first to get back to that seat. */
export type Entry = { type: "create"; setup: BattleSetup; name: string } | { type: "join"; room: string; name: string; seatId?: string };

const SEATS = "together-seat-";

/** The seat this tab had in the room. */
export const savedSeat = (room: string): string | undefined => sessionStorage.getItem(SEATS + room) ?? undefined;

/** The part of a WebSocket that is used here. */
export type Socket = {
  readyState: number;
  send: (text: string) => void;
  close: () => void;
  onopen: (() => void) | null;
  onclose: ((event?: { code?: number; reason?: string }) => void) | null;
  onmessage: ((event: { data: unknown }) => void) | null;
};

const OPEN = 1;
/** The server closes with this code when coming back is no use. Its reason, if it has one, is for the visitor. */
const ENDED = 4000;
/** Each time half as long to half as long again: after a break many browsers come back at once. */
const WAITS_MS = [500, 1000, 1500, 3000, 5000];
/** During a battle the room speaks all the time. A phone does not always notice that it is cut off. */
const SILENCE_MS = 3000;

export class RoomLink {
  private socket: Socket | null = null;
  private tries = 0;
  private retry: ReturnType<typeof setTimeout> | undefined;
  private silence: ReturnType<typeof setTimeout> | undefined;
  private inBattle = false;
  private refused = false;
  private closed = false;
  /** The room's answer to "rejoin" is still to come. */
  private returning = false;
  /** The room has let this connection in. */
  private inside = false;
  /** Chosen while the connection was broken, to be sent when it is back. */
  private team: TeamMember[] | null = null;
  private ready: boolean | null = null;

  constructor(
    private entry: Entry,
    private listener: Listener,
    private open: () => Socket = () => new WebSocket(ROOM_SERVER) as unknown as Socket,
  ) {
    this.connect();
  }

  private connect() {
    this.listener.onLink(this.tries ? "broken" : "connecting");
    let socket: Socket;
    try {
      socket = this.open();
    } catch {
      this.again();
      return;
    }
    this.socket = socket;
    this.inside = false;
    socket.onopen = () => {
      if (socket === this.socket) this.enter();
    };
    socket.onmessage = (event) => {
      if (socket === this.socket) this.receive(String(event.data));
    };
    socket.onclose = (event) => {
      if (socket !== this.socket) return;
      if (event?.code !== ENDED) return this.again();
      if (event.reason) this.listener.onError(event.reason);
      this.end();
    };
  }

  private enter() {
    const { entry } = this;
    this.returning = entry.type === "join" && Boolean(entry.seatId);
    if (entry.type === "create") this.post(entry);
    else if (entry.seatId) this.post({ type: "rejoin", room: entry.room, seatId: entry.seatId });
    else this.post({ type: "join", room: entry.room, name: entry.name });
  }

  private again() {
    clearTimeout(this.silence);
    this.socket = null;
    if (this.closed) return;
    this.listener.onLink("broken");
    const wait = WAITS_MS[Math.min(this.tries, WAITS_MS.length - 1)] * (0.5 + Math.random());
    this.tries++;
    clearTimeout(this.retry);
    this.retry = setTimeout(() => this.connect(), wait);
  }

  /** Not by itself into the room again: every try would fail, and count as a wrong code. */
  private end() {
    if (this.closed) return;
    this.close(false);
    this.listener.onLink("ended");
  }

  /** Gives this connection up and opens a new one. */
  private drop() {
    const socket = this.socket;
    this.again();
    socket?.close();
  }

  private listen() {
    clearTimeout(this.silence);
    if (!this.inBattle) return;
    this.silence = setTimeout(() => {
      if (this.refused) this.end();
      else this.drop();
    }, SILENCE_MS);
  }

  private receive(text: string) {
    let message: FromRoom;
    try {
      message = JSON.parse(text);
    } catch {
      return;
    }
    this.refused = message.type === "error" && !this.returning;
    if (message.type === "room") {
      this.tries = 0;
      this.returning = false;
      this.inside = true;
      const { room, you, seatId, setup, ready, playing } = message;
      this.entry = { type: "join", room, name: this.entry.name, seatId };
      sessionStorage.setItem(SEATS + room, seatId);
      this.listener.onLink("open");
      if (!playing) this.inBattle = false;
      this.listener.onRoom({ room, you, setup, ready, playing });
      const late = { team: this.team, ready: this.ready };
      this.team = this.ready = null;
      if (late.team) this.setTeam(late.team);
      if (late.ready !== null) this.setReady(late.ready);
    } else if (message.type === "state") {
      this.battle(message.state.stage);
      this.listener.onState(message.state, message.events, message.ackOf);
    } else if (message.type === "change") {
      this.battle(message.change.stage);
      this.listener.onChange(message.change, message.events, message.ackOf);
    } else if (message.type === "error") {
      if (this.returning && this.entry.type === "join") {
        // The seat is not kept any more. There may still be a free one.
        this.entry = { ...this.entry, seatId: undefined };
        this.enter();
      } else {
        this.listener.onError(message.message);
        if (!this.inside) return this.end();
      }
    }
    this.listen();
  }

  private battle(stage: BattleState["stage"] | undefined) {
    if (stage) this.inBattle = stage !== "won" && stage !== "lost";
  }

  private post(message: ToRoom): boolean {
    if (this.socket?.readyState !== OPEN) return false;
    this.socket.send(JSON.stringify(message));
    return true;
  }

  setTeam(team: TeamMember[]) {
    this.team = this.post({ type: "team", team }) ? null : team;
  }

  setReady(ready: boolean) {
    this.ready = this.post({ type: "ready", ready }) ? null : ready;
  }

  /** `false`: there is no connection at the moment, the action is lost. */
  act(action: Action): boolean {
    return this.post({ type: "action", action });
  }

  playAgain(newSeed: boolean) {
    this.post({ type: "again", newSeed });
  }

  /** The phone was locked or changed its network: do not wait for the next try. */
  wake() {
    if (this.closed || this.socket?.readyState === OPEN) return;
    clearTimeout(this.retry);
    const socket = this.socket;
    this.socket = null;
    socket?.close();
    this.tries = Math.max(1, this.tries);
    this.connect();
  }

  /** `leave`: give the seat to a bot at once, else it is kept for a while. */
  close(leave: boolean) {
    this.closed = true;
    if (leave) this.post({ type: "leave" });
    if (leave && this.entry.type === "join") sessionStorage.removeItem(SEATS + this.entry.room);
    clearTimeout(this.retry);
    clearTimeout(this.silence);
    const socket = this.socket;
    this.socket = null;
    socket?.close();
  }
}

/** The link that lets others in. */
export const roomAddress = (origin: string, room: string) => `${origin}/together?room=${encodeURIComponent(room)}`;
