/**
 * The moves the server knows. It plays an unknown move as "no move" without an error, which would be
 * a wrong result that looks real, so the names are checked first.
 */
import { readJson, sendPatiently } from "./client";
import { UnsupportedError } from "./mapping";

let known: Promise<Set<string>> | null = null;

export function knownMoves(): Promise<Set<string>> {
  if (!known) {
    // Small and useful for every later question, so it is not cancelled with the one that needs it.
    known = sendPatiently("moves", { headers: { Accept: "application/json" } }, new AbortController().signal)
      .then((response) => readJson<{ move: { moveId?: string }[] }>(response))
      .then((body) => new Set(body.move.flatMap((m) => (m.moveId ? [m.moveId] : []))));
    // A failed download is tried again with the next question.
    known.catch(() => {
      known = null;
    });
  }
  return known;
}

export async function checkMoves(moves: string[]): Promise<void> {
  const server = await knownMoves();
  const missing = moves.find((move) => !server.has(move));
  if (missing) {
    throw new UnsupportedError(`The Pokebattler server does not know the move ${missing.replaceAll("_", " ").toLowerCase()}.`);
  }
}
