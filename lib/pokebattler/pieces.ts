/**
 * Which calculations the Pokebattler server takes part in. One line per piece, changed one at a time:
 *
 *   off      the server is not asked
 *   beside   PokéChespin calculates and is shown first, the server's answer stands beside it
 *   default  the server calculates, PokéChespin's calculation stays one click away
 *
 * The two raid pieces know only "off" and "beside". Everything "off": the site is as it was without the server.
 */
export type PieceState = "off" | "beside" | "default";

export const PIECES = {
  raidOneTeam: "beside",
  raidSeveralTeams: "beside",
  maxBattle: "beside",
  maxRankings: "beside",
  raidRankings: "off",
} as const satisfies Record<string, PieceState>;

export type Piece = keyof typeof PIECES;

export function stateOf(piece: Piece): PieceState {
  return PIECES[piece];
}

/** The choice of who calculates makes sense only when the server is the default somewhere. */
export const HAS_CHOICE = (Object.values(PIECES) as PieceState[]).includes("default");
