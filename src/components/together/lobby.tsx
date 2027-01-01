"use client";

/** The room before the battle: who is there, your team, and whether everybody is ready. */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { TeamMember } from "../../../lib/multiplayer/types";
import { moveName, pokemonName, type GameData } from "./data";
import { roomAddress, type Link, type Room } from "./room";
import { ROLES, TIERS, WEATHER, finished, seatName, type DraftTeam } from "./setup";
import { BOX } from "./styles";
import { TeamEditor, TeamPicture } from "./team-editor";

type LobbyProps = { data: GameData; room: Room; link: Link; onTeam: (team: TeamMember[]) => void; onReady: (ready: boolean) => void; onLeave: () => void };

export function Lobby({ data, room, link, onTeam, onReady, onLeave }: LobbyProps) {
  const { setup, you, ready } = room;
  const [team, setTeam] = useState<DraftTeam>(() => setup.seats[you].team);
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const address = roomAddress(window.location.origin, room.room);
  const people = setup.seats.filter((s) => !s.bot).length;
  const amReady = Boolean(ready[you]);
  const complete = finished(team);

  const change = (next: DraftTeam) => {
    setTeam(next);
    const whole = finished(next);
    if (whole) onTeam(whole);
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
  return (
    <div className="space-y-4">
      {link !== "open" && link !== "ended" && <p className="rounded-lg bg-yellow-100 p-3 text-sm text-yellow-900" role="status">Connection lost. Trying to get back into the room...</p>}
      <section className={`${BOX} flex items-center gap-3`}>
        <TeamPicture data={data} pokemonId={setup.boss.pokemonId} className="h-16 w-16 shrink-0" />
        <div className="min-w-0 text-sm">
          <h2 className="text-base font-semibold">{pokemonName(data, setup.boss.pokemonId)}</h2>
          <p>{TIERS.find((t) => t.mode === setup.raidMode)?.name}, {WEATHER.find((w) => w.id === setup.weather)?.name.toLowerCase()}</p>
          <p className="text-muted-foreground">{moveName(setup.boss.fastMove)} and {moveName(setup.boss.chargedMove)}</p>
        </div>
      </section>

      {setup.seats.length > 1 && (
        <section className={`${BOX} space-y-2`} aria-labelledby="link-title">
          <h2 id="link-title" className="font-semibold">Room {room.room}</h2>
          <p className="text-sm text-muted-foreground">Send this link to the people you want to play with.</p>
          <div className="flex gap-2">
            <input readOnly aria-label="Link to this room" value={address} onFocus={(e) => e.target.select()} className="h-10 min-w-0 flex-1 rounded-md border bg-transparent px-2 text-sm" />
            <Button className="h-10 shrink-0" onClick={copy}>{copied ? "Copied" : "Copy link"}</Button>
          </div>
        </section>
      )}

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
        {editing && !amReady ? <TeamEditor data={data} team={team} battle={setup} onChange={change} /> : <p className="text-sm">{team.map((m) => m && pokemonName(data, m.pokemonId)).join(", ")}</p>}
      </section>

      <div className="flex gap-2">
        <Button className="h-12 flex-1 text-base" disabled={link !== "open" || !complete} onClick={() => onReady(!amReady)}>
          {amReady ? "Not ready after all" : people === 1 ? "Start" : "I am ready"}
        </Button>
        <Button variant="outline" className="h-12" onClick={onLeave}>Leave</Button>
      </div>
      <p className="text-center text-sm text-muted-foreground" role="status">
        {amReady ? "Waiting for the others to be ready." : people === 1 ? (setup.seats.length > 1 ? "Start now and the bots play along, or wait until your friends are here." : "You play this battle alone.") : "The battle starts when everybody is ready."}
      </p>
    </div>
  );
}
