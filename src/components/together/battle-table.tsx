import type { ReactNode } from "react";
import { BOX } from "./styles";

export type Numbers = { damage: number; dodges: number; faints: number };

/** One battle in numbers, a row for every trainer. */
export function BattleTable({ title, children, names, rows }: { title: string; children: ReactNode; names: string[]; rows: Numbers[] }) {
  const whole = rows.reduce((sum, r) => sum + r.damage, 0);
  return (
    <section className={`${BOX} min-w-0`} aria-label={title}>
      <h2 className="font-semibold">{title}</h2>
      <div className="text-sm text-muted-foreground">{children}</div>
      <table className="mt-3 w-full text-left text-sm">
        <thead>
          <tr className="text-xs text-muted-foreground">
            <th scope="col" className="py-1 font-normal">Trainer</th>
            <th scope="col" className="py-1 pl-2 text-right font-normal">Damage</th>
            <th scope="col" className="py-1 pl-2 text-right font-normal">Dodges</th>
            <th scope="col" className="py-1 pl-2 text-right font-normal">Fainted</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t">
              <th scope="row" className="max-w-0 truncate py-2 font-medium">{names[i]}</th>
              <td className="whitespace-nowrap py-2 pl-2 text-right tabular-nums">{row.damage} <span className="text-xs text-muted-foreground">{whole ? Math.round((row.damage / whole) * 100) : 0}%</span></td>
              <td className="py-2 pl-2 text-right tabular-nums">{row.dodges}</td>
              <td className="py-2 pl-2 text-right tabular-nums">{row.faints}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
