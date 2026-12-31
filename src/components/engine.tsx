"use client";

import { HAS_CHOICE, type Engine, type SimulationSummary } from "../../lib/pokebattler";
import { useEngine, type ServerQuestion } from "./use-engine";

const NAMES: Record<Engine, string> = { pokebattler: "Pokebattler server", pokechespin: "PokéChespin" };

/** Who calculates: the Pokebattler server or this site itself, in the browser. */
export function EngineSwitch({ className = "" }: { className?: string }) {
  const [engine, setEngine] = useEngine();
  if (!HAS_CHOICE) return null;
  return (
    <fieldset className={"flex flex-row flex-wrap items-center gap-2 text-sm " + className}>
      <legend className="sr-only">Calculated by</legend>
      <span aria-hidden="true">Calculated by</span>
      <span className="inline-flex rounded-lg border border-gray-400 overflow-hidden">
        {(["pokebattler", "pokechespin"] as const).map((option) => (
          <label
            key={option}
            className={
              "cursor-pointer px-3 py-2 focus-within:ring-2 focus-within:ring-inset focus-within:ring-blue-500 " +
              (engine === option ? "bg-blue-700 text-white font-semibold" : "bg-transparent")
            }
          >
            <input type="radio" name="engine" className="sr-only" checked={engine === option} onChange={() => setEngine(option)} />
            {NAMES[option]}
          </label>
        ))}
      </span>
    </fieldset>
  );
}

const BUTTON = "px-3 py-2 rounded-lg border border-gray-400 text-sm font-semibold";

/** What the server is doing, or why there is no result from it, with the way out. */
export function ServerStatus({ question, onUseOwn, onRetry, ownLabel = "Use the PokéChespin calculation" }: {
  question: ServerQuestion<unknown>;
  /** Left out when the other calculation is already on the page. */
  onUseOwn?: () => void;
  onRetry: () => void;
  ownLabel?: string;
}) {
  if (question.status === "idle" || question.status === "done") return null;
  if (question.status === "running") {
    return (
      <p role="status" className="mt-4 text-sm">
        {question.waitSeconds === null
          ? "The Pokebattler server is calculating..."
          : `The Pokebattler server is busy. Asking again in ${question.waitSeconds} seconds.`}
      </p>
    );
  }
  return (
    <div role="alert" className="mt-4 rounded-lg border border-amber-500 p-3 text-sm space-y-3">
      <p>{question.message} There is no result from it.</p>
      <div className="flex flex-wrap gap-2">
        {onUseOwn && <button type="button" className={BUTTON} onClick={onUseOwn}>{ownLabel}</button>}
        {question.status === "failed" && <button type="button" className={BUTTON} onClick={onRetry}>Try again</button>}
      </div>
    </div>
  );
}

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

export function speed({ calculationMs: ms, battles }: Pick<SimulationSummary, "calculationMs" | "battles">): string {
  if (ms === undefined) return "–";
  const time = ms < 1 ? "under 1 ms" : ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`;
  return `${time} for ${battles === 1 ? "1 battle" : `${battles} battles`}`;
}

function chance(summary: SimulationSummary): string {
  if (summary.battles === 1) return summary.winRatio === 1 ? "won (1 battle)" : "lost (1 battle)";
  return `${Math.round(summary.winRatio * 1000) / 10}% of ${summary.battles} battles`;
}

/** The results next to each other. With one result it is a plain list of its numbers. */
export function EngineComparison({ results, notes = [] }: { results: SimulationSummary[]; notes?: string[] }) {
  if (results.length === 0) return null;
  const rows: [string, (s: SimulationSummary) => string][] = [
    ["Won in time", chance],
    ["Time to win", (s) => seconds(s.timeToWinMs) + (s.winRatio === 1 ? "" : " (estimate)")],
    ["Boss HP taken in time", (s) => `${Math.round(s.damage)} (${Math.round((s.damage / s.bossHp) * 100)}%)`],
    ["DPS per trainer", (s) => s.dpsPerTrainer.toFixed(1)],
    ["Fainted per trainer", (s) => s.deaths.toFixed(1)],
    ["Calculated in", speed],
  ];
  return (
    <div className="mt-4 rounded-lg border border-gray-400 p-3 text-sm space-y-3">
      <table className="w-full text-left">
        <caption className="text-left font-semibold pb-2">
          {results.length > 1 ? "Both calculations" : `Calculated by ${results[0].engine === "pokebattler" ? "the Pokebattler server" : "PokéChespin"}`}
        </caption>
        {results.length > 1 && (
          <thead>
            <tr>
              <td />
              {results.map((s) => (
                <th key={s.engine} scope="col" className="py-1 pl-2 font-semibold">{NAMES[s.engine]}</th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map(([label, show]) => (
            <tr key={label} className="border-t border-gray-400/40 align-top">
              <th scope="row" className="py-1 pr-2 font-normal">{label}</th>
              {results.map((s) => (
                <td key={s.engine} className="py-1 pl-2 font-semibold tabular-nums">{show(s)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {notes.length > 0 && (
        <ul className="list-disc pl-5 space-y-1">
          {notes.map((note) => <li key={note}>{note}</li>)}
        </ul>
      )}
    </div>
  );
}
