/**
 * A battle that several people play together. Empty seats are bots.
 *
 * The room server owns the battle. Everybody sends actions, the server steps the battle and sends the new state.
 * The same engine (engine.ts) runs in the browser, so a tap shows at once; the server's state always wins.
 * Same setup, same seed, same actions: same battle.
 */

/** The battle goes in turns, as the game does: every move, hit and swap begins and ends on one. A tap counts for the turn it falls in. */
export const STEP_MS = 500;
/** The battle clock starts at -COUNTDOWN_MS; the fight begins at 0. */
export const COUNTDOWN_MS = 3000;
/** A Max phase begins with an entrance, the only time in it to swap. */
export const MAX_ENTRANCE_MS = 8000;
/** Then three turns. Each one lasts this long, also when all have chosen; who has not chosen by then uses Max attack. */
export const MAX_TURN_MS = 3000;

export type BattleKind = "max" | "raid";

export interface TeamMember {
  pokemonId: string;
  /** [level, attack, defence, stamina], as everywhere in PoGoAPI. */
  stats: [number, number, number, number];
  fastMove: string;
  chargedMove: string;
  secondChargedMove?: string | null;
  /** Levels of Max attack, Max Guard and Max Spirit, 0 when not unlocked. */
  maxMoves?: [number, number, number];
}

export interface Seat {
  /** Empty for a bot. Chosen by the visitor, shown to the others. */
  name: string;
  bot: boolean;
  /** What a bot is here to do. */
  role?: "attack" | "tank" | "heal";
  team: TeamMember[];
  friendship: number;
  mushroom?: boolean;
  adventureEffect?: string;
}

export interface BattleSetup {
  kind: BattleKind;
  raidMode: string;
  /** In a Max battle `fastMove` is the attack on everybody and `chargedMove` the one on a single player, as on the Dynamax page. */
  boss: { pokemonId: string; fastMove: string; chargedMove: string };
  /** As in PoGoAPI, "EXTREME" for none. */
  weather: string;
  helpers?: number;
  seats: Seat[];
  /** Decides what the boss does. The room sends 0 instead while the battle goes on, to browsers and to the bot server. */
  seed: number;
}

/**
 * What a person or a bot can do. `t` is the time on the battle clock in ms: a bot's action waits for it, a person's
 * is done when it arrives. An action during a move is kept until the move ends; a later one replaces it,
 * but a fast attack does not push away another action.
 * "fast" is one attack, with `hold: true` one after the other until `hold: false`. "orb" is a dodge towards the orb.
 */
export type Action =
  | { seat: number; t: number; do: "fast"; hold?: boolean }
  | { seat: number; t: number; do: "charged" | "charged2" | "dodge" | "orb" }
  | { seat: number; t: number; do: "swap"; to: number }
  /** Only during the entrance, `maxTurn` 0. */
  | { seat: number; phase: number; do: "maxSwap"; to: number }
  /** `turn` is the one that is running now. The first choice counts. */
  | { seat: number; phase: number; turn: 1 | 2 | 3; do: "maxAttack" | "maxGuard" | "maxSpirit" };

export interface MemberState { hp: number; maxHp: number; energy: number; shield: number; fainted: boolean }

export interface SeatState {
  active: number;
  members: MemberState[];
  /** The move being used, null when the Pokémon is free. */
  move: { id: string; kind: "fast" | "charged" | "charged2" | "dodge" | "swap"; startedAt: number; hitsAt: number; endsAt: number } | null;
  hasOrb: boolean;
  damage: number;
  dodges: number;
  faints: number;
  /** How many turns of this Max phase the seat has chosen, 0 outside of it. */
  chosen: number;
}

export interface BossState {
  hp: number;
  maxHp: number;
  energy: number;
  /** The warning: it is getting desperate. */
  enraged: boolean;
  /** Its attacks are stronger from now on. */
  desperate: boolean;
  /**
   * What the players can see coming. `target` is null for a spread attack: it hits everybody and cannot be dodged. A focus
   * attack has one target, whose dodge counts from announcedAt to dodgeUntil; `dodged`: it has done so. The boss begins
   * its move at castsAt.
   */
  next: { id: string; target: number | null; announcedAt: number; castsAt: number; dodgeUntil: number; hitsAt: number; dodged: boolean } | null;
}

export interface BattleState {
  t: number;
  /** "max": the clock `t` stands still and `maxLeft` runs. */
  stage: "countdown" | "fight" | "max" | "won" | "lost";
  maxMeter: number;
  maxPhase: number;
  /** In a Max phase 0 is its entrance. */
  maxTurn: 0 | 1 | 2 | 3;
  /** How long the entrance or the turn still lasts in ms, 0 outside of a Max phase. */
  maxLeft: number;
  seats: SeatState[];
  boss: BossState;
}

/** "orb": somebody has taken one. "rejected" goes only to the one who tried. */
export type BattleEvent =
  | { t: number; kind: "hit"; from: number | "boss"; to: number | "boss"; move: string; damage: number; dodged?: boolean }
  | { t: number; kind: "orb" | "dodge" | "faint" | "rejected"; seat: number; why?: string }
  | { t: number; kind: "swap"; seat: number; to: number }
  | { t: number; kind: "heal" | "shield"; from: number; to: number; amount: number }
  | { t: number; kind: "phase"; phase: number }
  | { t: number; kind: "enraged" | "desperate" | "won" | "lost" };

/**
 * The question to the Pokebattler server: what do these bots do next? (POST <api>/bots/actions)
 * It holds only what a player could see. The answer is a few seconds of actions; the room asks again when they run
 * out or when something happens the bot could not know: an attack is announced, somebody faints, a Max phase starts.
 */
export interface BotQuestion {
  setup: BattleSetup;
  state: BattleState;
  bots: number[];
  forMs: number;
}
export interface BotAnswer { actions: Action[] }
/** The questions of many rooms go together: `{ battles: BotQuestion[] }`. The answers come in the same order; `message` says why there is none. */
export interface BotAnswers { battles: (BotAnswer | { message: string })[] }

/** Browser to room. */
export type ToRoom =
  | { type: "create"; setup: BattleSetup; name: string }
  | { type: "join"; room: string; name: string }
  /** Back to your own seat, within a minute after the connection was lost. */
  | { type: "rejoin"; room: string; seatId: string }
  | { type: "leave" }
  | { type: "team"; team: TeamMember[] }
  | { type: "ready"; ready: boolean }
  | { type: "action"; action: Action }
  | { type: "again"; newSeed: boolean };

/** Only what is different: objects and lists (as { index: ... }) go down to the changed values. See changes.ts. */
export type Change<T> = T extends (infer U)[] ? { [index: number]: Change<U> } : T extends object ? { [K in keyof T]?: Change<T[K]> } : T;

/**
 * Room to browser. "state" is the whole battle: at the start, after joining and after a reconnect. "change" follows
 * when something other than the clocks is different, and once a second. `ackOf` counts your actions the room has handled.
 * "room" comes whenever somebody joins, leaves, is ready or changes the team; `seatId` is yours alone, for "rejoin".
 */
export type FromRoom =
  | { type: "room"; room: string; you: number; seatId: string; setup: BattleSetup; ready: boolean[]; playing: boolean }
  | { type: "state"; state: BattleState; events: BattleEvent[]; ackOf?: number }
  | { type: "change"; change: Change<BattleState>; events: BattleEvent[]; ackOf?: number }
  | { type: "error"; message: string };
