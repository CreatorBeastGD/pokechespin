"use client";

/** A new room: the boss, your team and the bots. */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Calculator } from "../../../lib/calculations";
import { BOT_LEVELS, BOT_MAX_LEVELS } from "../../../lib/max-team";
import { chargedMovesOf, pokemonName, pokemonOf, type GameData } from "./data";
import { MAX_TRAINERS, ROLES, TIERS, WEATHER, botTeam, finished, missing, withTrainers, type Draft, type DraftSeat, type Role } from "./setup";
import { BOX, FIELD } from "./styles";
import { MoveSelect, TeamEditor, TeamPicture } from "./team-editor";

const bossesOf = (data: GameData, raidMode: string, chosen: string) => {
  const known = Calculator.GetBossesFromBossList(raidMode).filter((id) => pokemonOf(data, id));
  return (chosen && !known.includes(chosen) ? [chosen, ...known] : known).map((id) => ({ id, name: pokemonName(data, id) })).sort((a, b) => a.name.localeCompare(b.name));
};

type BotProps = { place: number; data: GameData; draft: Draft; seat: DraftSeat; onChange: (part: Partial<DraftSeat>) => void };

/** One bot: what it does, how strong it is and what it brings. */
function BotSeat({ place, data, draft, seat, onChange }: BotProps) {
  const team = botTeam(draft, seat, data);
  const given = finished(seat.team) !== null;
  return (
    <fieldset className="min-w-0 space-y-2 border-t pt-3">
      <legend className="sr-only">Seat {place}</legend>
      <div className="flex min-h-10 items-center justify-between gap-2">
        <p className="text-sm font-medium" aria-hidden="true">Seat {place}</p>
        {team && <div className="flex shrink-0">{team.map((m, i) => <TeamPicture key={i} data={data} pokemonId={m.pokemonId} className="h-10 w-10" />)}</div>}
      </div>
      <p className="text-xs text-muted-foreground">
        {team ? `${seat.roleTeam ? "The best team for this role" : "The team from the calculator"}: ${team.map((m) => pokemonName(data, m.pokemonId)).join(", ")}` : "Choose the boss to see its team."}
      </p>
      <label className="block text-xs text-muted-foreground">
        Role
        <select className={FIELD} value={seat.role} onChange={(e) => onChange({ role: e.target.value as Role })}>
          {ROLES.map((r) => <option key={r.role} value={r.role}>{r.name}: {r.does}</option>)}
        </select>
      </label>
      {seat.roleTeam && (
        <div className="grid grid-cols-2 gap-2">
          <label className="min-w-0 text-xs text-muted-foreground">
            Level
            <select className={FIELD} value={seat.level} onChange={(e) => onChange({ level: Number(e.target.value) })}>
              {BOT_LEVELS.map((level) => <option key={level} value={level}>{level}</option>)}
            </select>
          </label>
          <label className="min-w-0 text-xs text-muted-foreground">
            Max moves
            <select className={FIELD} value={seat.maxLevel} onChange={(e) => onChange({ maxLevel: Number(e.target.value) })}>
              {BOT_MAX_LEVELS.map((level) => <option key={level} value={level}>Level {level}</option>)}
            </select>
          </label>
        </div>
      )}
      {given && (
        <button type="button" className="min-h-10 text-left text-sm text-blue-700 underline dark:text-blue-300" onClick={() => onChange({ roleTeam: !seat.roleTeam })}>
          {seat.roleTeam ? "Use the team from the calculator" : "Use the best team for this role"}
        </button>
      )}
    </fieldset>
  );
}

type MakeProps = { data: GameData; draft: Draft; custom: boolean; busy: boolean; onChange: (draft: Draft) => void; onMake: () => void };

export function MakeRoom({ data, draft, custom, busy, onChange, onMake }: MakeProps) {
  const [tried, setTried] = useState(false);
  const bosses = bossesOf(data, draft.raidMode, draft.boss.pokemonId);
  const attacks = chargedMovesOf(pokemonOf(data, draft.boss.pokemonId));
  const problem = missing(draft);
  const chooseBoss = (pokemonId: string) => {
    const [first = "", second = first] = chargedMovesOf(pokemonOf(data, pokemonId));
    onChange({ ...draft, boss: { pokemonId, fastMove: first, chargedMove: second } });
  };
  const seat = (i: number, part: Partial<Draft["seats"][number]>) => onChange({ ...draft, seats: draft.seats.map((s, j) => (j === i ? { ...s, ...part } : s)) });
  const make = () => {
    setTried(true);
    if (!problem) onMake();
  };
  return (
    <div className="space-y-4">
      <section className={`${BOX} space-y-3`} aria-labelledby="boss-title">
        <h2 id="boss-title" className="font-semibold">The battle</h2>
        {custom && <p className="text-sm text-muted-foreground">Custom battles of the calculator cannot be played together. Choose one of these.</p>}
        <div className="flex items-center gap-3">
          {draft.boss.pokemonId && <TeamPicture data={data} pokemonId={draft.boss.pokemonId} className="h-20 w-20 shrink-0" />}
          <div className="grid min-w-0 flex-1 gap-2">
            <label className="text-xs text-muted-foreground">
              Difficulty
              <select className={FIELD} value={draft.raidMode} onChange={(e) => onChange({ ...draft, raidMode: e.target.value, boss: { pokemonId: "", fastMove: "", chargedMove: "" } })}>
                {TIERS.map((t) => <option key={t.mode} value={t.mode}>{t.name}</option>)}
              </select>
            </label>
            <label className="text-xs text-muted-foreground">
              Boss
              <select className={FIELD} value={draft.boss.pokemonId} onChange={(e) => chooseBoss(e.target.value)}>
                <option value="" disabled>Choose a boss</option>
                {bosses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </label>
          </div>
        </div>
        {draft.boss.pokemonId && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <MoveSelect data={data} label="Spread attack, hits everybody" moves={attacks} value={draft.boss.fastMove} onChange={(fastMove) => onChange({ ...draft, boss: { ...draft.boss, fastMove } })} />
            <MoveSelect data={data} label="Focus attack, hits one trainer" moves={attacks} value={draft.boss.chargedMove} onChange={(chargedMove) => onChange({ ...draft, boss: { ...draft.boss, chargedMove } })} />
          </div>
        )}
        <label className="block text-xs text-muted-foreground">
          Weather
          <select className={FIELD} value={draft.weather} onChange={(e) => onChange({ ...draft, weather: e.target.value })}>
            {WEATHER.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </label>
      </section>

      <section className={`${BOX} space-y-3`} aria-labelledby="team-title">
        <h2 id="team-title" className="font-semibold">Your team</h2>
        <TeamEditor data={data} team={draft.seats[0].team} battle={draft} role={draft.seats[0].role} onChange={(team, role) => seat(0, { team, role })} />
      </section>

      <section className={`${BOX} space-y-3`} aria-labelledby="seats-title">
        <h2 id="seats-title" className="font-semibold">The other trainers</h2>
        <p className="text-sm text-muted-foreground">A bot plays in each of these seats until somebody takes it with your link.</p>
        <label className="block text-xs text-muted-foreground">
          Trainers, with you
          <select className={FIELD} value={draft.seats.length} onChange={(e) => onChange(withTrainers(draft, Number(e.target.value)))}>
            {Array.from({ length: MAX_TRAINERS }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
          </select>
        </label>
        {draft.seats.slice(1).map((s, i) => (
          <BotSeat key={i} place={i + 2} data={data} draft={draft} seat={s} onChange={(part) => seat(i + 1, part)} />
        ))}
      </section>

      {tried && problem && <p className="text-sm text-red-600" role="alert">{problem}</p>}
      <Button className="h-12 w-full text-base" disabled={busy} onClick={make}>{busy ? "Making the room..." : "Make the room"}</Button>
    </div>
  );
}
