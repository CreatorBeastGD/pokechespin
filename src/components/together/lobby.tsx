"use client";

/** The waiting room: how to bring friends, who is there, your team, and the start, which is always on the screen. */
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { TeamMember } from "../../../lib/multiplayer/types";
import { moveName, pokemonName, type GameData } from "./data";
import { JobBox, useJobs } from "./jobs";
import { roomAddress, type Link, type Room } from "./room";
import { ROLES, TIERS, WEATHER, finished, seatName, type DraftTeam, type Role } from "./setup";
import { BOX } from "./styles";
import { TeamEditor, TeamPicture } from "./team-editor";

type LobbyProps = { data: GameData; room: Room; role: Role; link: Link; onTeam: (team: TeamMember[] | null, role: Role) => void; onReady: (ready: boolean) => void; onLeave: () => void };

const Step = ({ number, children }: { number: number; children: React.ReactNode }) => (
  <li className="flex gap-3">
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-700 text-sm font-semibold text-white" aria-hidden="true">{number}</span>
    <div className="min-w-0 flex-1 space-y-2 text-sm leading-6">{children}</div>
  </li>
);

export function Lobby({ data, room, role, link, onTeam, onReady, onLeave }: LobbyProps) {
  const { setup, you, ready } = room;
  const [team, setTeam] = useState<DraftTeam>(() => setup.seats[you].team);
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const jobs = useJobs(data, team, setup, role);
  const address = roomAddress(window.location.origin, room.room);
  const people = setup.seats.filter((s) => !s.bot).length;
  const bots = setup.seats.length - people;
  const waiting = setup.seats.filter((s, i) => !s.bot && !ready[i]).length;
  const amReady = Boolean(ready[you]);
  const complete = finished(team);

  // The page before this one was long, and one was at its end.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const change = (next: DraftTeam, nextRole: Role) => {
    setTeam(next);
    onTeam(finished(next), nextRole);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // The address is there to be copied by hand.
    }
  };
  const canShare = typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches;
  // Whoever closes the list of apps has changed their mind: nothing to say.
  const share = () => navigator.share({ title: `Max battle against ${pokemonName(data, setup.boss.pokemonId)}`, url: address }).catch(() => undefined);

  const botsPlay = bots === 1 ? "A bot plays in the empty seat" : `Bots play in the ${bots} empty seats`;
  return (
    <div className="space-y-4">
      {link !== "open" && link !== "ended" && <p className="rounded-lg bg-yellow-100 p-3 text-sm text-yellow-900" role="status">Connection lost. Trying to get back into the room...</p>}
      <section className={`${BOX} space-y-4`} aria-labelledby="lobby-title">
        <div className="flex items-center gap-3">
          <TeamPicture data={data} pokemonId={setup.boss.pokemonId} className="h-16 w-16 shrink-0" />
          <div className="min-w-0 text-sm">
            <h2 id="lobby-title" className="text-lg font-semibold leading-tight">Waiting room {room.room}</h2>
            <p>{pokemonName(data, setup.boss.pokemonId)}, {TIERS.find((t) => t.mode === setup.raidMode)?.name}, {WEATHER.find((w) => w.id === setup.weather)?.name.toLowerCase()}</p>
            <p className="text-muted-foreground">{moveName(setup.boss.fastMove)} and {moveName(setup.boss.chargedMove)}</p>
          </div>
        </div>
        {setup.seats.length > 1 ? (
          <ol className="space-y-3">
            <Step number={1}>
              <p><strong>Play with friends?</strong> Send them this link. Each one takes the seat of a bot.</p>
              <div className="flex gap-2">
                <input readOnly aria-label="Link to this room" value={address} onFocus={(e) => e.target.select()} className="h-10 min-w-0 flex-1 rounded-md border bg-transparent px-2 text-sm" />
                <Button variant="outline" className="h-10 shrink-0" onClick={copy}>{copied ? "Copied" : "Copy link"}</Button>
                {canShare && <Button className="h-10 shrink-0" onClick={share}>Share</Button>}
              </div>
            </Step>
            <Step number={2}>
              <p>{people === 1
                ? <><strong>Press Start</strong> when everybody is here, or right now to play alone. {botsPlay}.</>
                : <><strong>Press I am ready.</strong> The battle starts when all {people} of you are ready.{bots > 0 && ` ${botsPlay}.`}</>}</p>
            </Step>
          </ol>
        ) : <p className="text-sm">You play this battle alone. <strong>Press Start</strong> when you are ready.</p>}
      </section>

      <section className={`${BOX} space-y-2`} aria-labelledby="who-title">
        <h2 id="who-title" className="font-semibold">Trainers</h2>
        <ul className="divide-y">
          {setup.seats.map((seat, i) => (
            <li key={i} className="flex items-center gap-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{i === you ? `${seat.name || "You"} (you)` : seatName(setup, i, you)}</p>
                <p className="text-xs text-muted-foreground">{seat.bot ? `${ROLES.find((r) => r.role === seat.role)?.name ?? "Attacker"}, until somebody takes this seat` : ready[i] ? "Ready" : "Not ready yet"}</p>
              </div>
              <div className="flex shrink-0">{seat.team.map((m, j) => <TeamPicture key={j} data={data} pokemonId={m.pokemonId} className="h-10 w-10" />)}</div>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${BOX} space-y-3`} aria-labelledby="own-title">
        <div className="flex items-center justify-between">
          <h2 id="own-title" className="font-semibold">Your team</h2>
          <Button variant="outline" size="sm" disabled={amReady || (editing && !complete)} onClick={() => setEditing(!editing)}>{editing ? "Done" : "Change"}</Button>
        </div>
        {editing && !amReady ? <TeamEditor data={data} team={team} battle={setup} role={role} onChange={change} />
          : jobs.some(Boolean) ? <JobBox data={data} team={team} jobs={jobs} role={role} onRole={(next) => change(team, next)} />
            : <p className="text-sm">{team.map((m) => m && pokemonName(data, m.pokemonId)).join(", ")}</p>}
      </section>

      <div className="sticky bottom-0 z-10 -mx-3 space-y-2 border-t bg-[var(--background)] px-3 pt-3" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
        <p className="text-center text-sm" role="status">
          {amReady ? `Waiting for ${waiting === 1 ? "one more trainer" : `${waiting} more trainers`} to be ready.` : people === 1 ? (bots ? "You are the only one here so far." : "Ready when you are.") : `${people} trainers are here.`}
        </p>
        <div className="flex gap-2">
          <Button className="h-12 flex-1 text-base" disabled={link !== "open" || !complete} onClick={() => onReady(!amReady)}>
            {amReady ? "Not ready after all" : people === 1 ? "Start" : "I am ready"}
          </Button>
          <Button variant="outline" className="h-12" onClick={onLeave}>Leave</Button>
        </div>
      </div>
    </div>
  );
}
