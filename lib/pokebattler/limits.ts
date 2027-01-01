import type { SimulationSummary } from "./types";

/**
 * The server ends a battle when the first trainer's team faints for the third time, also when the
 * other trainers still fight. It then counts as lost although its own estimate is inside the timer.
 */
export function stoppedEarlyNotes(server: Pick<SimulationSummary, "winRatio" | "timeToWinMs" | "timeLimitMs">): string[] {
  if (server.winRatio >= 0.995 || server.timeToWinMs >= server.timeLimitMs) return [];
  return ["Pokebattler ends a battle when the team has fainted three times and counts it as lost. Its estimated time to win is inside the timer, so its share of won battles is too low here."];
}
