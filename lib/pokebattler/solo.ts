/**
 * The Solo Multi-simulator (`PoGoAPI.RaidSimulatorSTATUS`) and the same question to the server.
 *
 * It plays one trainer alone: it reads neither the number of teams nor Party Power nor the
 * friendship of the page, so none of them goes to the server either.
 */
import { UnsupportedError } from "./mapping";
import { raidFromPage, type RaidPage } from "./page";
import type { RaidAnswer, RaidInput } from "./types";

/** `dps`, `dpsd` (dodges charged attacks) or `ct` (Catch Tank), one per Pokémon of the team. */
export type SoloRole = "dps" | "dpsd" | "ct";

export function soloRaidFromPage(page: Omit<RaidPage, "peopleCount" | "partyPower" | "avoidCharged">, roles: string[]): RaidInput {
  const catchTank = roles.indexOf("ct");
  if (catchTank !== roles.lastIndexOf("ct")) throw new UnsupportedError("The Pokebattler server plays one Catch Tank, not several.");
  const others = [...new Set(roles.filter((role) => role !== "ct"))];
  if (others.length === 0) throw new UnsupportedError("A Catch Tank needs another Pokémon that attacks.");
  if (others.length > 1) throw new UnsupportedError("On the Pokebattler server either all attacking Pokémon dodge or none.");
  const input = raidFromPage({ ...page, peopleCount: 1, partyPower: false, avoidCharged: others[0] === "dpsd" });
  return { ...input, team: { ...input.team, friendship: 0 }, ...(catchTank >= 0 ? { catchTank } : {}) };
}

/** The numbers that both have for one trainer alone. */
export type SoloSummary = {
  battles: number;
  /** Share of the battles won in time, 0 to 1. */
  winRatio: number;
  /** Average damage to the boss within the timer. */
  damage: number;
  bossHp: number;
  /** Average time of the won battles. `null` when nothing was won, or when it is not known. */
  wonInMs: number | null;
  /** How long the calculation took. */
  calculationMs?: number;
};

/** One battle of `RaidSimulatorSTATUS`, or several added up. */
export function ownSoloSummary(battles: { success: boolean; totalTDO: number[]; seconds: number }[], bossHp: number): SoloSummary {
  const damage = battles.map((b) => Math.min(bossHp, b.totalTDO.reduce((sum, tdo) => sum + tdo, 0)));
  const average = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / (values.length || 1);
  const won = battles.filter((b) => b.success);
  return {
    battles: battles.length, winRatio: won.length / (battles.length || 1), damage: average(damage), bossHp,
    wonInMs: won.length ? average(won.map((b) => b.seconds)) * 1000 : null,
  };
}

/** The server's average time counts lost battles too, so it is the time of the won ones only when all were won. */
export const serverSoloSummary = (answer: RaidAnswer): SoloSummary => ({ ...answer, wonInMs: answer.winRatio === 1 ? answer.timeToWinMs : null });
