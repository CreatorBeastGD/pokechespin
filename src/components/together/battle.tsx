"use client";

/** The battle: the clock of the page, the buttons and the keys. What happens comes from the feed. */
import { useEffect, useRef, useState, type PointerEvent as FieldEvent, type ReactNode } from "react";
import { maxPick } from "../../../lib/max-team";
import { MAX_ENTRANCE_MS, MAX_TURN_MS, STEP_MS, type Action, type BattleSetup } from "../../../lib/multiplayer/types";
import { BattleView, KeyHint, isOut, onPress } from "./battle-view";
import { pokemonName, type GameData } from "./data";
import type { BattleFeed, Look } from "./feed";
import { useJobs } from "./jobs";
import { readKeys, type GameAction } from "./keys";
import type { Link } from "./room";
import { seatName, type Role } from "./setup";

/** A touch that lasts longer keeps attacking until it ends. */
const HOLD_MS = 250;
const SWIPE_PX = 45;
const NOTE_MS = 1500;
const TURNS = 3;

type MaxMove = "maxAttack" | "maxGuard" | "maxSpirit";
const CHOICES: { do: MaxMove; name: string; does: string; key: GameAction }[] = [
  { do: "maxAttack", name: "Max Attack", does: "damage", key: "fast" },
  { do: "maxGuard", name: "Max Guard", does: "shield for you", key: "charged" },
  { do: "maxSpirit", name: "Max Spirit", does: "heals everybody", key: "charged2" },
];

const BIG = "relative flex h-16 min-w-0 flex-1 touch-manipulation select-none flex-col items-center justify-center rounded-xl border border-stone-400 bg-amber-50 px-1 text-sm font-semibold leading-tight text-stone-900 disabled:opacity-40";

/** Why the room did not take an action. Empty: the player sees it anyway. */
const REFUSED: Record<string, string> = { energy: "Not enough energy", "no orb": "There is no Max orb now", locked: "This Max move is not unlocked", turn: "Too late for this turn", "no swap now": "Swap when the next Max phase starts" };

/** Without `Omit`, each kind of action keeps its own fields. */
type Without<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

type BattleProps = {
  setup: BattleSetup;
  data: GameData;
  you: number;
  /** What the jobs of your Pokémon depend on. */
  role: Role;
  feed: BattleFeed;
  link: Link;
  /** What the room said last when it refused something. */
  problem: string;
  /** `false`: the connection is broken. */
  onAction: (action: Action) => boolean;
  onLeave: () => void;
};

export function Battle({ setup, data, you, role, feed, link, problem, onAction, onLeave }: BattleProps) {
  const [now, setNow] = useState(() => performance.now());
  const [note, setNote] = useState({ text: "", at: 0 });
  const [leaving, setLeaving] = useState(false);
  const [picked, setPicked] = useState<{ part: string; move: MaxMove } | null>(null);
  const jobs = useJobs(data, setup.seats[you].team, setup, role);
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    let frame = requestAnimationFrame(function draw() {
      setNow(performance.now());
      frame = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setLeaving(false), 3000);
    return () => clearTimeout(timer);
  }, [leaving]);

  const look = feed.look(now) as Look;
  const { state, events, chosen, left } = look;
  const { stage } = state;
  const me = state.seats[you];
  const out = isOut(me);
  const fighting = stage === "fight" && !out && link === "open";
  /** A Max phase: first its entrance, the only time in it to swap, then the turns. */
  const entrance = stage === "max" && state.maxTurn === 0;
  const swapping = entrance && !out && link === "open";
  const choosing = stage === "max" && !entrance && !out && chosen < state.maxTurn && link === "open";
  const part = `${state.maxPhase} ${state.maxTurn}`;
  const grown = stage !== "max" ? 0 : !entrance || still ? 1 : 1 - left / MAX_ENTRANCE_MS;
  const { next } = state.boss;
  const alarm = fighting && next?.target === you && look.t < next.dodgeUntil && me.move?.kind !== "dodge" && !events.some(({ event: e }) => e.kind === "dodge" && e.seat === you && e.t >= next.announcedAt);

  const send = (action: Without<Action, "seat">) => {
    const whole = { ...action, seat: you } as Action;
    if (onAction(whole)) feed.act(whole, performance.now());
  };
  /** The turn in which something is done. */
  const t = () => Math.floor(feed.time(performance.now()) / STEP_MS) * STEP_MS;

  // Fast attacks: one for a tap, more for as long as it is held.
  const holding = useRef<{ timer: ReturnType<typeof setTimeout>; on: boolean } | null>(null);
  const letGo = () => {
    const held = holding.current;
    holding.current = null;
    if (!held) return;
    clearTimeout(held.timer);
    if (held.on) send({ t: t(), do: "fast", hold: false });
  };
  const attack = () => {
    if (!fighting || holding.current) return;
    send({ t: t(), do: "fast" });
    const held = {
      on: false,
      timer: setTimeout(() => {
        held.on = true;
        handlers.current.send({ t: t(), do: "fast", hold: true });
      }, HOLD_MS),
    };
    holding.current = held;
  };
  const dodge = () => fighting && send({ t: t(), do: "dodge" });
  const orb = () => fighting && me.hasOrb && send({ t: t(), do: "orb" });
  const energy = me.members[me.active].energy;
  const costOf = (which: "charged" | "charged2") => {
    const id = which === "charged" ? setup.seats[you].team[me.active].chargedMove : setup.seats[you].team[me.active].secondChargedMove;
    return -(data.moves.find((m) => m.moveId === id)?.energyDelta ?? -100);
  };
  const canCharge = (which: "charged" | "charged2") => fighting && energy >= costOf(which);
  const charged = (which: "charged" | "charged2") => {
    if (canCharge(which)) send({ t: t(), do: which });
    else if (fighting) setNote({ text: REFUSED.energy, at: now });
  };
  const canSwap = (slot: number) => Boolean(me.members[slot]) && !me.members[slot].fainted && slot !== me.active && (fighting || swapping);
  const swap = (slot: number) => {
    if (!canSwap(slot)) return;
    send(stage === "max" ? { phase: state.maxPhase, do: "maxSwap", to: slot } : { t: t(), do: "swap", to: slot });
  };
  const levels = setup.seats[you].team[me.active].maxMoves ?? [1, 0, 0];
  const choose = (move: MaxMove) => {
    if (!choosing || !levels[CHOICES.findIndex((c) => c.do === move)]) return;
    setPicked({ part, move });
    send({ phase: state.maxPhase, turn: state.maxTurn as 1 | 2 | 3, do: move });
  };

  const [keys] = useState(() => ({ ...readKeys(localStorage.getItem("keybinds")), shown: window.matchMedia("(hover: hover) and (min-width: 480px)").matches }));
  const keyOf = (action: GameAction) => (keys.shown ? keys.nameOf(action) : null);
  const act = (action: GameAction) => {
    const choice = choosing && CHOICES.find((c) => c.key === action);
    if (choice) choose(choice.do);
    else if (action === "fast") attack();
    else if (action === "charged" || action === "charged2") charged(action);
    else if (action === "dodge") dodge();
    else if (action === "orb") orb();
    else swap(Number(action.slice(-1)) - 1);
  };
  const handlers = useRef({ act, letGo, send });
  handlers.current = { act, letGo, send };
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      const action = keys.actionOf(event.key);
      if (!action || event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      if (!event.repeat) handlers.current.act(action);
    };
    const up = (event: KeyboardEvent) => keys.actionOf(event.key) === "fast" && handlers.current.letGo();
    const away = () => handlers.current.letGo();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", away);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", away);
      if (holding.current) clearTimeout(holding.current.timer);
      holding.current = null;
    };
  }, [keys]);

  // A swipe over the field dodges, any other touch there is a fast attack.
  const swipe = useRef<number | null>(null);
  const end = () => {
    swipe.current = null;
    letGo();
  };
  const field = {
    onPointerDown: (event: FieldEvent) => {
      swipe.current = event.clientX;
      event.currentTarget.setPointerCapture(event.pointerId);
      attack();
    },
    onPointerMove: (event: FieldEvent) => {
      if (swipe.current === null || Math.abs(event.clientX - swipe.current) < SWIPE_PX) return;
      end();
      dodge();
    },
    onPointerUp: end,
    onPointerCancel: end,
  };

  const refused = events.findLast(({ event: e, at }) => e.kind === "rejected" && e.seat === you && now - at < NOTE_MS)?.event;
  const said = (refused?.kind === "rejected" && REFUSED[refused.why ?? ""]) || (now - note.at < NOTE_MS ? note.text : "");
  const seconds = Math.ceil(left / 1000);
  const mine = picked?.part === part ? CHOICES.find((c) => c.do === picked.move) : undefined;
  /** The one for this Max phase, when it can come in. */
  const bestSlot = jobs.findIndex((job) => job?.job === maxPick(role));
  const best = bestSlot >= 0 && !me.members[bestSlot].fainted ? pokemonName(data, setup.seats[you].team[bestSlot].pokemonId) : "";

  let banner: ReactNode = null;
  if (link === "ended") banner = problem;
  else if (link !== "open") banner = <>Connection lost<span className="block text-sm font-normal">Trying to get back into the battle...</span></>;
  else if (stage === "countdown") {
    banner = (
      <>
        <span className="block text-5xl tabular-nums">{Math.max(1, Math.ceil(-look.t / 1000))}</span>
        <span className="mt-1 block text-sm font-normal leading-snug">Tap to attack, hold to keep attacking.<br />Swipe to dodge. Tap a Pokémon to swap it in.</span>
      </>
    );
  } else if (stage === "won") banner = "You win!";
  else if (stage === "lost") banner = state.seats.every(isOut) ? "All Pokémon have fainted." : "Time is over.";
  else if (stage === "max") {
    banner = (
      <>
        <span className="flex items-center justify-center gap-2">{entrance ? "Max phase starts" : `Max move ${state.maxTurn} of ${TURNS}`}<span className="w-6 text-2xl leading-none tabular-nums text-fuchsia-300">{seconds}</span></span>
        <span className="block text-sm font-normal leading-snug">
          {out ? "You cheer for the others."
            : entrance ? (bestSlot === me.active || !best ? "You can swap now: tap a Pokémon below." : `Swap now: your ${maxPick(role)} is ${best}.`)
              : mine && !choosing ? `${mine.name} chosen` : "Choose your Max move"}
        </span>
        <span className="mt-1.5 block h-1.5 w-52 overflow-hidden rounded-full bg-stone-600" aria-hidden="true">
          <span className="block h-full origin-left bg-fuchsia-500" style={{ transform: `scaleX(${Math.min(1, left / (entrance ? MAX_ENTRANCE_MS : MAX_TURN_MS))})` }} />
        </span>
      </>
    );
  } else if (out) banner = <>Your Pokémon have all fainted<span className="block text-sm font-normal">You cheer for the others.</span></>;

  return (
    <BattleView
      setup={setup}
      data={data}
      you={you}
      state={state}
      t={look.t}
      now={now}
      events={events}
      jobs={jobs}
      grown={grown}
      alarm={alarm}
      banner={banner}
      controls={{ onCharged: charged, onSwap: swap, canCharge, canSwap, keyOf, field }}
    >
      <div className="shrink-0 space-y-2 rounded-2xl border border-stone-600 bg-stone-900 p-2 text-white">
        <div className="flex gap-2">
          {stage === "max" ? (
            CHOICES.map((c, i) => (
              <button key={c.do} type="button" aria-pressed={mine === c} className={`${BIG} ${mine === c ? "border-fuchsia-400 !bg-fuchsia-700 !text-white !opacity-100" : ""}`} disabled={!choosing || !levels[i]} {...onPress(() => choose(c.do))}>
                {c.name}
                <span className="text-xs font-normal">{levels[i] ? `Level ${levels[i]}, ${c.does}` : "Locked"}</span>
                {keys.shown && <KeyHint>{keys.nameOf(c.key)}</KeyHint>}
              </button>
            ))
          ) : (
            <>
              <button type="button" className={`${BIG} ${alarm ? "border-red-500 !bg-red-600 !text-white" : ""}`} disabled={!fighting} {...onPress(dodge)}>
                {alarm ? "Dodge now!" : "Dodge"}{keys.shown && <KeyHint>{keys.nameOf("dodge")}</KeyHint>}
              </button>
              <button
                type="button"
                className={BIG}
                disabled={!fighting}
                onPointerDown={attack}
                onPointerUp={letGo}
                onPointerLeave={letGo}
                onPointerCancel={letGo}
                onContextMenu={(event) => event.preventDefault()}
              >
                Attack<span className="text-xs font-normal">Hold to repeat</span>{keys.shown && <KeyHint>{keys.nameOf("fast")}</KeyHint>}
              </button>
              <button type="button" className={`${BIG} ${fighting && me.hasOrb ? "border-fuchsia-400 !bg-fuchsia-700 !text-white" : ""}`} disabled={!fighting || !me.hasOrb} {...onPress(orb)}>
                Max orb{fighting && me.hasOrb && <span className="text-xs font-normal">Take it</span>}{keys.shown && <KeyHint>{keys.nameOf("orb")}</KeyHint>}
              </button>
            </>
          )}
        </div>
        <div className="flex h-8 items-center justify-between gap-2 text-xs">
          <p className="min-w-0 flex-1 truncate pl-1" role="status">{said || `Your damage: ${me.damage}`}</p>
          <button type="button" className={`h-8 shrink-0 rounded-lg border px-3 font-semibold ${leaving ? "border-red-500 bg-red-600" : "border-stone-500"}`} onClick={() => (leaving ? onLeave() : setLeaving(true))}>
            {leaving ? "Press again to leave" : "Leave"}
          </button>
        </div>
      </div>
    </BattleView>
  );
}
