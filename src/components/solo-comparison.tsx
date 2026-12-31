import type { SoloSummary } from "../../lib/pokebattler";
import { speed } from "./engine";

const percent = (share: number) => `${Math.round(share * 1000) / 10}%`;

/** The Solo Multi-simulator beside the server: only the numbers that both of them have. */
export function SoloComparison({ own, server, notes }: { own: SoloSummary | null; server: SoloSummary; notes: string[] }) {
  const columns = [...(own ? [{ name: "PokéChespin", of: own }] : []), { name: "Pokebattler server", of: server }];
  const rows: [string, (s: SoloSummary) => string][] = [
    ["Won in time", (s) => `${percent(s.winRatio)} of ${s.battles} battles`],
    ["Average time of won battles", (s) => (s.wonInMs !== null ? `${(s.wonInMs / 1000).toFixed(1)} s` : s.winRatio > 0 ? "only known when all are won" : "none won")],
    ["Boss HP taken in time", (s) => `${Math.round(s.damage)} (${percent(s.damage / s.bossHp)})`],
    ["Calculated in", speed],
  ];
  return (
    <div className="mt-4 rounded-lg border border-gray-400 p-3 text-sm space-y-3">
      <table className="w-full text-left">
        <caption className="text-left font-semibold pb-2">{own ? "Both calculations" : "Calculated by the Pokebattler server"}</caption>
        <thead>
          <tr>
            <td />
            {columns.map((c) => <th key={c.name} scope="col" className="py-1 pl-2 font-semibold">{c.name}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, show]) => (
            <tr key={label} className="border-t border-gray-400/40 align-top">
              <th scope="row" className="py-1 pr-2 font-normal">{label}</th>
              {columns.map((c) => <td key={c.name} className="py-1 pl-2 font-semibold tabular-nums">{show(c.of)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="list-disc pl-5 space-y-1">{notes.map((note) => <li key={note}>{note}</li>)}</ul>
    </div>
  );
}
