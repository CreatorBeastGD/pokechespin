/**
 * The Solo Multi-simulator (`PoGoAPI.RaidSimulatorSTATUS`) and the same question to the server.
 *
 * It plays one trainer alone: it reads neither the number of teams nor Party Power nor the
 * friendship of the page, so none of them goes to the server either.
 */
import { UnsupportedError } from "./mapping";
import { raidFromPage, type RaidPage } from "./page";
import type { RaidAnswer, RaidInput, SoloPlan, TankStay } from "./types";

/** `dps`, `dpsd` (dodges charged attacks) or `ct` (Catch Tank), one per Pokémon of the team. */
export type SoloRole = "dps" | "dpsd" | "ct";

const placesOf = (roles: string[], is: (role: string) => boolean) => [...roles.keys()].filter((i) => is(roles[i]));

/**
 * What the simulated trainer of this page does with these roles. Beside the roles it always leaves
 * early: with a Pokémon that will not reach its next charged attack, or right after one when the
 * boss's would be the end of it.
 */
export function toSoloPlan(roles: string[], stay: TankStay): SoloPlan {
  const mains = placesOf(roles, (role) => role !== "ct");
  const tank = placesOf(roles, (role) => role === "ct");
  const dodgeSlots = placesOf(roles, (role) => role === "dpsd");
  if (mains.length === 0) throw new UnsupportedError("A Catch Tank needs another Pokémon that attacks.");
  return {
    mains,
    // On this page a Catch Tank has no limit of charged attacks.
    ...(tank.length ? { tank, build: stay, casts: 9, bank: true } : {}),
    ...(dodgeSlots.length ? { dodge: "always" as const, dodgeSlots } : {}),
    leave: true,
    leaveAfterCharged: true,
    rejoin: "clean",
  };
}

export function soloRaidFromPage(page: Omit<RaidPage, "peopleCount" | "partyPower" | "avoidCharged">, roles: string[], stay: TankStay = "worth"): RaidInput {
  const superMega = page.raidMode === "raid-t7-supermega";
  if (superMega && new Set(roles).size > 1) throw new UnsupportedError("In a Super Mega Raid the Pokebattler server plays no roles.");
  const input = raidFromPage({ ...page, peopleCount: 1, partyPower: false, avoidCharged: superMega && roles[0] === "dpsd" });
  const pokemon = input.team.pokemon.map((p, i) => (leavesOutSecondMove(p.secondChargedMove, roles[i]) ? { ...p, secondChargedMove: null } : p));
  return { ...input, team: { ...input.team, pokemon, friendship: 0 }, ...(superMega ? {} : { soloPlan: toSoloPlan(roles, stay) }) };
}

/**
 * Up to version 1.10.6 of the server a Catch Tank with two charged attacks uses the cheaper one as
 * soon as it is ready and never reaches the one it stays for, so it goes there with one.
 */
const leavesOutSecondMove = (secondChargedMove: unknown, role: string) => role === "ct" && Boolean(secondChargedMove);

export const tankNotes = (secondChargedMoves: RaidPage["secondChargedMove"], roles: string[]): string[] =>
  roles.some((role, i) => leavesOutSecondMove(secondChargedMoves?.[i]?.moveId, role))
    ? ["On the Pokebattler server a Catch Tank plays with its first charged attack only, for now."] : [];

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
