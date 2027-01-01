import { answerTime, ask, readJson, sendPatiently, type AskOptions } from "./client";
import { movesOf, serverOrder, toRaidAnswer, toRaidFight, type ServerResult } from "./mapping";
import { checkMoves } from "./moves";
import type { RaidAnswer, RaidInput } from "./types";

/**
 * Simulates a raid on the Pokebattler server: 100 battles with a boss that attacks at random.
 *
 * Throws `UnsupportedError` when the server cannot answer this (use the site's own calculation),
 * `PokebattlerError` when it does not answer, and an `AbortError` when it was cancelled.
 */
export async function simulateRaid(input: RaidInput, options: AskOptions): Promise<RaidAnswer> {
  const request = toRaidFight(input);
  const body = JSON.stringify(request);
  return ask(`fights ${body}`, options, async (signal) => {
    const start = performance.now();
    await checkMoves(movesOf(input));
    const response = await sendPatiently(
      "fights",
      { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body },
      signal,
      options.onWait,
    );
    const result = await readJson<ServerResult>(response);
    const answer = toRaidAnswer(input, result);
    return { ...answer, battle: { request, result, places: serverOrder(input) }, calculationMs: answerTime("fights", start) };
  });
}
