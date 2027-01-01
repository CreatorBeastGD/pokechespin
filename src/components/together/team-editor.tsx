"use client";

/** Three Pokémon with their moves, short enough for a phone. */
import { useId, useState } from "react";
import { X } from "lucide-react";
import { PokeboxButton } from "@/components/ImportFromPokeboxDial";
import { Input } from "@/components/ui/input";
import { PoGoAPI } from "../../../lib/PoGoAPI";
import type { TeamMember } from "../../../lib/multiplayer/types";
import type { SlotPokemon } from "../../../lib/pokebox/pokemon";
import { jobsOf, startsWith, type MaxBattle } from "../../../lib/max-team";
import { fillSlots, teamMember } from "../../../lib/pokebox/team";
import { chargedMovesOf, fastMovesOf, moveName, moveOf, pokemonName, pokemonOf, search, type GameData } from "./data";
import { Picture, spriteFor } from "./sprites";
import { JobBox, JobTag, useJobs } from "./jobs";
import type { DraftTeam, Role } from "./setup";
import { FIELD } from "./styles";

/** A search field with a short list under it. */
export function PokemonSearch({ data, label, onChoose }: { data: GameData; label: string; onChoose: (id: string) => void }) {
  const [text, setText] = useState("");
  const found = search(data, text);
  const choose = (id: string) => {
    setText("");
    onChoose(id);
  };
  return (
    <div className="relative">
      <Input aria-label={label} placeholder={label} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && found[0] && choose(found[0].id)} className="h-10" />
      {found.length > 0 && (
        <ul className="absolute inset-x-0 top-11 z-20 overflow-hidden rounded-md border border-gray-300 bg-white text-black shadow-lg dark:border-gray-700 dark:bg-gray-800 dark:text-white">
          {found.map(({ id, name }) => (
            <li key={id}>
              <button type="button" className="w-full px-3 py-2 text-left text-sm hover:bg-gray-200 dark:hover:bg-gray-700" onClick={() => choose(id)}>{name}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function MoveSelect({ data, label, moves, value, none, onChange }: { data: GameData; label: string; moves: string[]; value: string; none?: string; onChange: (id: string) => void }) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="text-xs text-muted-foreground">{label}</label>
      <select id={id} className={FIELD} value={value} onChange={(e) => onChange(e.target.value)}>
        {none !== undefined && <option value="">{none}</option>}
        {moves.map((move) => <option key={move} value={move}>{moveName(move)} ({PoGoAPI.formatTypeName(moveOf(data, move).type ?? "POKEMON_TYPE_NORMAL")})</option>)}
      </select>
    </div>
  );
}

const LEVELS = Array.from({ length: 101 }, (_, i) => 51 - i / 2);
const IVS = Array.from({ length: 16 }, (_, i) => 15 - i);
const STATS = ["Level", "Attack", "Defense", "HP"];
const MAX_MOVES = ["Max Attack", "Max Guard", "Max Spirit"];

/** A Pokémon as it is when it has just been chosen. */
export function newMember(data: GameData, pokemonId: string): TeamMember | null {
  const pokemon = pokemonOf(data, pokemonId);
  const [fastMove] = fastMovesOf(pokemon);
  const [chargedMove] = chargedMovesOf(pokemon);
  return fastMove && chargedMove ? { pokemonId, stats: [40, 15, 15, 15], fastMove, chargedMove, secondChargedMove: null, maxMoves: [1, 1, 1] } : null;
}

function Numbers({ names, values, choices, show, onChange }: { names: string[]; values: number[]; choices: (i: number) => number[]; show: (value: number, i: number) => string; onChange: (values: number[]) => void }) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${names.length}, minmax(0, 1fr))` }}>
      {names.map((name, i) => (
        <label key={name} className="min-w-0 text-xs text-muted-foreground">
          {name}
          <select className={FIELD} value={values[i]} onChange={(e) => onChange(values.map((v, j) => (j === i ? Number(e.target.value) : v)))}>
            {[...new Set([...choices(i), values[i]])].sort((a, b) => b - a).map((v) => <option key={v} value={v}>{show(v, i)}</option>)}
          </select>
        </label>
      ))}
    </div>
  );
}

type EditorProps = { data: GameData; team: DraftTeam; battle: MaxBattle; role: Role; onChange: (team: DraftTeam, role: Role) => void };

/** `battle`: what a team for a role is chosen against. `role`: what the jobs of the Pokémon depend on. */
export function TeamEditor({ data, team, battle, role, onChange }: EditorProps) {
  const jobs = useJobs(data, team, battle, role);
  const [open, setOpen] = useState(() => Math.max(0, team.findIndex((m) => !m)));
  const [problem, setProblem] = useState("");
  const member = team[open];
  const pokemon = member && pokemonOf(data, member.pokemonId);
  const put = (next: TeamMember | null) => {
    setProblem("");
    onChange(team.map((m, i) => (i === open ? next : m)), role);
  };
  const change = (part: Partial<TeamMember>) => member && put({ ...member, ...part });
  const choose = (id: string) => {
    const next = newMember(data, id);
    if (next) put(next);
    else setProblem(`${pokemonName(data, id)} has no moves yet.`);
  };
  const bring = (picks: SlotPokemon[], first: number, forRole?: Role) => {
    const ready = picks.filter((pick) => pick.fastMove && pick.chargedMove);
    setProblem(ready.length < picks.length ? "A Pokémon of your Pokebox without attacks was left out." : "");
    const next = fillSlots<TeamMember | null>(team, ready, first, teamMember, null);
    onChange(forRole ? inOrder(next, forRole) : next, forRole ?? role);
  };
  /** The battle begins with the first one, so that is the one to fight with between the Max phases. */
  const inOrder = (next: DraftTeam, forRole: Role): DraftTeam => {
    const whole = next.filter((m): m is TeamMember => m !== null);
    if (whole.length < next.length) return next;
    const first = jobsOf(whole, battle, forRole, data).findIndex((job) => job?.job === startsWith(forRole));
    return first > 0 ? [next[first], ...next.filter((_, i) => i !== first)] : next;
  };
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Your team">
        {team.map((m, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={i === open}
            onClick={() => setOpen(i)}
            className={`flex min-w-0 flex-col items-center rounded-lg border p-2 ${i === open ? "border-blue-500 ring-1 ring-blue-500" : "border-gray-300 dark:border-gray-700"}`}
          >
            {m ? <TeamPicture data={data} pokemonId={m.pokemonId} className="h-14 w-14" /> : <span className="flex h-14 items-center text-2xl text-muted-foreground" aria-hidden="true">+</span>}
            <span className="w-full truncate text-center text-xs">{m ? pokemonName(data, m.pokemonId) : `Pokémon ${i + 1}`}</span>
            {jobs[i] && <JobTag job={jobs[i].job} className="mt-1 text-xs leading-5" />}
          </button>
        ))}
      </div>
      <JobBox data={data} team={team} jobs={jobs} role={role} onRole={(next) => onChange(team, next)} />
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1"><PokemonSearch key={open} data={data} label={member ? "Choose another Pokémon" : "Search for a Pokémon"} onChoose={choose} /></div>
        {member && (
          <button type="button" aria-label={`Remove ${pokemonName(data, member.pokemonId)}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-gray-300 dark:border-gray-700" onClick={() => put(null)}>
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
      {problem && <p className="text-sm text-red-600" role="alert">{problem}</p>}
      {member && pokemon && (
        <div className="space-y-2">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <MoveSelect data={data} label="Fast attack" moves={fastMovesOf(pokemon)} value={member.fastMove} onChange={(fastMove) => change({ fastMove })} />
            <MoveSelect data={data} label="Charged attack" moves={chargedMovesOf(pokemon)} value={member.chargedMove} onChange={(chargedMove) => change({ chargedMove, ...(member.secondChargedMove === chargedMove ? { secondChargedMove: null } : {}) })} />
            <MoveSelect data={data} label="Second charged attack" none="None" moves={chargedMovesOf(pokemon).filter((m) => m !== member.chargedMove)} value={member.secondChargedMove ?? ""} onChange={(id) => change({ secondChargedMove: id || null })} />
          </div>
          <Numbers names={STATS} values={member.stats} choices={(i) => (i === 0 ? LEVELS : IVS)} show={String} onChange={(stats) => change({ stats: stats as TeamMember["stats"] })} />
          <Numbers names={MAX_MOVES} values={member.maxMoves ?? [1, 0, 0]} choices={(i) => (i === 0 ? [3, 2, 1] : [3, 2, 1, 0])} show={(v) => (v ? `Level ${v}` : "Locked")} onChange={(maxMoves) => change({ maxMoves: maxMoves as TeamMember["maxMoves"] })} />
        </div>
      )}
      <PokeboxButton kind="max" slot={open + 1} teamSize={team.length} pokemonList={data.pokemon} allMoves={data.moves} imageLinks={data.images} englishText={data.names} onFill={bring}
        roles={{ battle: battle.boss.pokemonId && battle.boss.fastMove && battle.boss.chargedMove ? battle : null, types: data.types }} />
    </div>
  );
}

export function TeamPicture({ data, pokemonId, className }: { data: GameData; pokemonId: string; className: string }) {
  const [sprite, setSprite] = useState(() => ({ pokemonId, ...spriteFor(data, pokemonId) }));
  // Made once for each Pokémon, because a picture can be a shiny one by chance.
  if (sprite.pokemonId !== pokemonId) setSprite({ pokemonId, ...spriteFor(data, pokemonId) });
  return <Picture src={sprite.front} fallback={sprite.fallback} alt="" className={`${className} object-contain`} />;
}
