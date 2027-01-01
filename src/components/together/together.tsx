"use client";

/** Max battles with up to four people: make or join a room, play, see the result. */
import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Navbar from "@/components/navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { BattleSetup, BattleState } from "../../../lib/multiplayer/types";
import { Battle } from "./battle";
import { useGameData, type GameData } from "./data";
import { BattleFeed, makeForecast } from "./feed";
import { Lobby } from "./lobby";
import { MakeRoom } from "./make-room";
import { Result } from "./result";
import { ROOM_SERVER, RoomLink, savedSeat, type Entry, type Link, type Room } from "./room";
import { cleanName, draftFrom, finished, isCustom, newSeed, readRole, readTeam, toSetup, type Draft, type Role } from "./setup";
import { BOX } from "./styles";
import "./together.css";

const NAME = "together-name";
const TEAM = "together-team";
const ROLE = "together-role";
/** The last picture stays this long before the result. */
const LAST_PICTURE_MS = 2000;

type Session = {
  link: Link;
  room: Room | null;
  feed: BattleFeed | null;
  stage: BattleState["stage"] | null;
  /** How the battle ended. */
  end: BattleState | null;
  /** Somebody wants to play again, and the visitor still looks at the result. */
  reopened: boolean;
};
const NOTHING: Session = { link: "connecting", room: null, feed: null, stage: null, end: null, reopened: false };
/** Back to the room before the battle. */
const LOBBY = { feed: null, stage: null, end: null, reopened: false };

/** One visit to a room, from the way in until one leaves. */
function useRoom(data: GameData | null, onIn: (room: string) => void) {
  const link = useRef<RoomLink | null>(null);
  const feed = useRef<BattleFeed | null>(null);
  const room = useRef<Room | null>(null);
  const wantsAgain = useRef(false);
  const [session, setSession] = useState<Session | null>(null);
  const [problem, setProblem] = useState("");
  const change = (part: Partial<Session>) => setSession((before) => ({ ...(before ?? NOTHING), ...part }));

  const leave = (message = "") => {
    const wasIn = room.current !== null;
    link.current?.close(wasIn && !message);
    link.current = null;
    feed.current = null;
    room.current = null;
    setSession(null);
    setProblem(message);
  };
  const enter = (entry: Entry) => {
    if (!data) return;
    leave();
    const show = (now: number) => {
      const look = feed.current?.look(now);
      if (look) change({ feed: feed.current, stage: look.state.stage, end: look.state.stage === "won" || look.state.stage === "lost" ? look.state : null, reopened: false });
    };
    setSession(NOTHING);
    link.current = new RoomLink(entry, {
      onLink: (now) => change({ link: now }),
      onRoom: (next) => {
        if (room.current?.room !== next.room) onIn(next.room);
        room.current = next;
        // The room tells the seed only when a battle is over. Without one it is open for the next battle.
        const open = !next.setup.seed;
        setSession((before) => {
          const now = { ...(before ?? NOTHING), room: next };
          // The battle could not go on, for example after an update of the server.
          if (open && !next.playing && now.stage && !now.end) return { ...now, ...LOBBY };
          if (!open || !now.end) return now;
          return wantsAgain.current ? { ...now, ...LOBBY } : { ...now, reopened: true };
        });
      },
      onState: (state, events, ackOf) => {
        const now = performance.now();
        const { current } = room;
        if (!current) return;
        if (!feed.current || state.stage === "countdown") feed.current = new BattleFeed(current.you, forecastFor(current.setup, data));
        feed.current.begin(state, events, now, ackOf);
        wantsAgain.current = false;
        show(now);
      },
      onChange: (next, events, ackOf) => {
        const now = performance.now();
        feed.current?.change(next, events, now, ackOf);
        // The picture looks at the feed by itself. The page only has to know the part of the battle.
        if (next.stage) show(now);
      },
      onError: (message) => (room.current ? setProblem(message) : leave(message)),
    });
  };

  useEffect(() => {
    const wake = () => document.visibilityState === "visible" && link.current?.wake();
    window.addEventListener("online", wake);
    document.addEventListener("visibilitychange", wake);
    return () => {
      window.removeEventListener("online", wake);
      document.removeEventListener("visibilitychange", wake);
      // Going to another page is not leaving: for a while the seat waits.
      link.current?.close(false);
      link.current = null;
    };
  }, []);
  const playAgain = (seed: boolean) => {
    wantsAgain.current = true;
    link.current?.playAgain(seed);
  };
  return { session, problem, enter, leave, link, playAgain, toLobby: () => change(LOBBY) };
}

/** Without a forecast the battle can still be played, only a little later than the taps. */
function forecastFor(setup: BattleSetup, data: GameData) {
  try {
    return makeForecast(setup, data);
  } catch (error) {
    console.error(error);
    return null;
  }
}

/** During a battle nothing else of the page is there, and it does not scroll. */
function Whole({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = before;
    };
  }, []);
  return (
    <div className="fixed inset-0 z-[9999] bg-stone-950 text-white">
      <div className="mx-auto flex h-[100dvh] max-w-[620px] flex-col overflow-y-auto p-2 sm:py-4" style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))", paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}>
        {children}
      </div>
    </div>
  );
}

export default function Together() {
  const params = useSearchParams();
  const pathname = usePathname();
  const { data, failed, again } = useGameData();
  const invited = params.get("room") ?? "";
  const [name, setName] = useState("");
  const [draft, setDraft] = useState<Draft>(() => draftFrom(new URLSearchParams(params)));
  const [finale, setFinale] = useState(false);
  /** The role of the own team. `null`: as the seat had it, because its team is still the one of the bot. */
  const [role, setRole] = useState<Role | null>(null);
  /** The way back to the saved seat is for a page that was loaded again, not for a room this page is in or has left. */
  const tried = useRef(false);
  // The address leads back into the room when the page is loaded again. The router would build the page anew and
  // with it a second connection, so only the address changes.
  const { session, problem, enter, leave, link, playAgain, toLobby } = useRoom(data, (room) => {
    tried.current = true;
    window.history.replaceState(null, "", `${pathname}?room=${encodeURIComponent(room)}`);
  });

  useEffect(() => {
    setName(localStorage.getItem(NAME) ?? "");
    // The team of the calculator comes before the last one used here.
    setDraft((before) => (before.seats[0].team.some(Boolean) ? before : { ...before, seats: before.seats.map((s, i) => (i ? s : { ...s, team: readTeam(localStorage.getItem(TEAM)), role: readRole(localStorage.getItem(ROLE)) ?? s.role })) }));
  }, []);
  useEffect(() => {
    if (!session?.end) return setFinale(false);
    const timer = setTimeout(() => setFinale(true), LAST_PICTURE_MS);
    return () => clearTimeout(timer);
  }, [session?.end]);
  // The page was loaded again: back to the seat without a question.
  useEffect(() => {
    if (!data || tried.current || !invited) return;
    tried.current = true;
    const seatId = savedSeat(invited);
    if (!seatId) return;
    setRole(readRole(localStorage.getItem(ROLE)));
    enter({ type: "join", room: invited, name: cleanName(localStorage.getItem(NAME) ?? "") || "Trainer", seatId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, invited]);

  const myName = () => {
    const clean = cleanName(name) || "Trainer";
    localStorage.setItem(NAME, clean);
    return clean;
  };
  const keepTeam = (team: unknown, its: Role) => {
    if (team) localStorage.setItem(TEAM, JSON.stringify(team));
    localStorage.setItem(ROLE, its);
    setRole(its);
  };
  const make = () => {
    if (!data) return;
    const clean = myName();
    keepTeam(finished(draft.seats[0].team), draft.seats[0].role);
    enter({ type: "create", name: clean, setup: toSetup(draft, clean, newSeed(), data) });
  };
  const join = () => {
    const seatId = savedSeat(invited);
    setRole(seatId ? readRole(localStorage.getItem(ROLE)) : null);
    enter({ type: "join", room: invited, name: myName(), seatId });
  };
  const out = () => {
    leave();
    window.history.replaceState(null, "", pathname);
  };

  if (!ROOM_SERVER) return <Frame><p className="text-center">Playing together is not available here.</p></Frame>;
  if (failed) return <Frame><p className="text-center" role="alert">The Pokémon could not be loaded. <button type="button" className="link" onClick={again}>Try again</button></p></Frame>;
  if (!data) return <Frame><p className="text-center" role="status">Loading...</p></Frame>;

  const room = session?.room;
  const ownRole = role ?? room?.setup.seats[room.you].role ?? "attack";
  if (room && session.feed && session.stage && !(session.end && finale)) {
    return (
      <Whole>
        <Battle setup={room.setup} data={data} you={room.you} role={ownRole} feed={session.feed} link={session.link} problem={problem} onAction={(action) => link.current?.act(action) ?? false} onLeave={out} />
      </Whole>
    );
  }
  if (room && session.end) {
    return (
      <Frame wide>
        {problem && <p className="text-sm text-red-600" role="alert">{problem}</p>}
        <Result setup={room.setup} state={session.end} you={room.you} data={data} reopened={session.reopened} onAgain={playAgain} onLobby={toLobby} onLeave={out} />
      </Frame>
    );
  }
  if (room) {
    return (
      <Frame>
        {problem && <p className="text-sm text-red-600" role="alert">{problem}</p>}
        <Lobby
          key={room.room}
          data={data}
          room={room}
          role={ownRole}
          link={session.link}
          onTeam={(team, its) => {
            keepTeam(team, its);
            if (team) link.current?.setTeam(team);
          }}
          onReady={(ready) => link.current?.setReady(ready)}
          onLeave={out}
        />
      </Frame>
    );
  }
  const busy = session !== null;
  return (
    <Frame>
      <section className={`${BOX} space-y-2`}>
        <label className="block text-sm font-semibold" htmlFor="together-name">Your name</label>
        <Input id="together-name" value={name} maxLength={20} placeholder="Trainer" autoComplete="nickname" onChange={(e) => setName(e.target.value)} className="h-10" />
        <p className="text-xs text-muted-foreground">The others in the room see it. You do not need an account.</p>
      </section>
      {problem && <p className="rounded-lg bg-red-100 p-3 text-sm text-red-800" role="alert">{problem}</p>}
      {busy && session.link === "broken" && <p className="rounded-lg bg-yellow-100 p-3 text-sm text-yellow-900" role="status">The room server cannot be reached. Trying again... <button type="button" className="underline" onClick={() => leave()}>Stop</button></p>}
      {invited ? (
        <section className={`${BOX} space-y-3`}>
          <h2 className="font-semibold">You are invited to room {invited}</h2>
          <Button className="h-12 w-full text-base" disabled={busy} onClick={join}>{busy ? "Joining..." : "Join the room"}</Button>
          <button type="button" className="link text-sm" onClick={out}>Make a room of your own</button>
        </section>
      ) : <MakeRoom data={data} draft={draft} custom={isCustom(new URLSearchParams(params))} busy={busy} onChange={setDraft} onMake={make} />}
    </Frame>
  );
}

function Frame({ wide, children }: { wide?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-3 text-card-foreground">
      <h1 className="my-5 text-center text-3xl font-bold">Play a Max battle together</h1>
      <Navbar />
      <main className={`w-full space-y-4 ${wide ? "max-w-4xl" : "max-w-lg"}`}>{children}</main>
    </div>
  );
}
