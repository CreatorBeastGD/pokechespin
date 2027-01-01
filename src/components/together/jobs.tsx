"use client";

/** What each Pokémon of the own team is for: one word, and a box that explains it. */
import { useMemo } from "react";
import { jobsOf, type Job, type JobName, type MaxBattle } from "../../../lib/max-team";
import type { TeamMember } from "../../../lib/multiplayer/types";
import { pokemonName, type GameData } from "./data";
import { ROLES, type DraftTeam, type Role } from "./setup";
import { FIELD } from "./styles";

const COLORS: Record<JobName, string> = { Attacker: "bg-red-700", Charger: "bg-amber-700", Tank: "bg-sky-700", Healer: "bg-green-700", Backup: "bg-stone-600" };

export const JobTag = ({ job, className = "" }: { job: JobName; className?: string }) => (
  <span className={`rounded px-1.5 text-center font-semibold text-white ${COLORS[job]} ${className}`}>{job}</span>
);

/** One for each slot, `null` for an empty one and while the boss is not chosen. */
export function useJobs(data: GameData, team: DraftTeam, battle: MaxBattle, role: Role): (Job | null)[] {
  const { raidMode, weather, boss: { pokemonId, fastMove, chargedMove } } = battle;
  return useMemo(() => {
    const members = team.filter((m): m is TeamMember => m !== null);
    if (!pokemonId || !fastMove || !chargedMove || !members.length) return team.map(() => null);
    try {
      const jobs = jobsOf(members, { raidMode, weather, boss: { pokemonId, fastMove, chargedMove } }, role, data);
      return team.map((m) => (m ? jobs[members.indexOf(m)] : null));
    } catch (error) {
      console.error(error);
      return team.map(() => null);
    }
  }, [data, team, raidMode, weather, pokemonId, fastMove, chargedMove, role]);
}

export function JobBox({ data, team, jobs, role, onRole }: { data: GameData; team: DraftTeam; jobs: (Job | null)[]; role: Role; onRole?: (role: Role) => void }) {
  if (!jobs.some(Boolean)) return null;
  return (
    <section className="space-y-2 rounded-lg border border-blue-300 bg-blue-50 p-3 text-stone-900 dark:border-blue-800 dark:bg-blue-950 dark:text-stone-100" aria-label="What each Pokémon does">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h3 className="text-sm font-semibold">What each Pokémon does</h3>
        {onRole && (
          <label className="flex items-center gap-2 whitespace-nowrap text-xs">
            Your role
            <select className={`${FIELD} !w-28`} value={role} onChange={(e) => onRole(e.target.value as Role)}>
              {ROLES.map((r) => <option key={r.role} value={r.role}>{r.name}</option>)}
            </select>
          </label>
        )}
      </div>
      <ul className="space-y-2">
        {team.map((m, i) => {
          const job = jobs[i];
          return m && job && (
            <li key={i} className="flex gap-2 text-sm">
              <JobTag job={job.job} className="h-5 w-[72px] shrink-0 text-xs leading-5" />
              <p className="min-w-0"><span className="font-semibold">{pokemonName(data, m.pokemonId)}.</span> {job.does}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
