/** What comes from browsers: cleaned, cut and checked before anything else looks at it. */
import { randomBytes, randomInt } from "node:crypto";
import type { Action } from "../../lib/multiplayer/types";

export const NAME_LENGTH = 20;
export const CODE_LENGTH = 8;
// Without letters and digits that look alike: 31 to the power of 8 codes.
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ2345678";

export const newCode = () => Array.from({ length: CODE_LENGTH }, () => LETTERS[randomInt(LETTERS.length)]).join("");
export const newId = () => randomBytes(16).toString("hex");
export const newSeed = () => randomInt(1, 2 ** 32);

/** As typed or pasted: small letters, spaces and dashes do not matter. */
export function cleanCode(text: unknown): string | null {
  const code = typeof text === "string" ? text.slice(0, 40).toUpperCase().replace(/[\s-]/g, "") : "";
  return code.length === CODE_LENGTH && [...code].every((letter) => LETTERS.includes(letter)) ? code : null;
}

/**
 * Whether a page from there may use the rooms. `allowed` is like "https://pokechespin.net, https://*.vercel.app";
 * empty allows every page. A program that is no browser sends no origin, and could write anything there.
 */
export function mayConnect(origin: string | undefined, allowed: readonly string[]): boolean {
  if (!allowed.length || origin === undefined) return true;
  return allowed.some((pattern) => {
    const [start, ...rest] = pattern.toLowerCase().replace(/\/$/, "").split("*");
    if (!rest.length) return origin.toLowerCase() === start;
    const end = rest.join("*");
    const middle = origin.toLowerCase().slice(start.length, origin.length - end.length);
    return origin.length > start.length + end.length && origin.toLowerCase().startsWith(start) && origin.toLowerCase().endsWith(end) && !/[/:@]/.test(middle);
  });
}

export function cleanName(text: unknown): string {
  if (typeof text !== "string") return "";
  // Control characters, invisible ones and those that turn the direction of the text.
  const visible = text.slice(0, 200).normalize("NFKC").replace(/[\p{C}\p{Zl}\p{Zp}\u034f\u115f\u1160\u3164]/gu, "").replace(/\s+/g, " ").trim();
  // Not more than two marks on a letter.
  return [...visible.replace(/(\p{M}{2})\p{M}+/gu, "$1")].slice(0, NAME_LENGTH).join("").trim();
}

/** Only the known fields, and always for the sender's own seat. Null when it is no action at all. */
export function cleanAction(raw: any, seat: number): Action | null {
  if (typeof raw !== "object" || raw === null) return null;
  const t = Number.isFinite(raw.t) ? raw.t : 0;
  switch (raw.do) {
    case "fast":
      return typeof raw.hold === "boolean" ? { seat, t, do: "fast", hold: raw.hold } : { seat, t, do: "fast" };
    case "charged":
    case "charged2":
    case "dodge":
    case "orb":
      return { seat, t, do: raw.do };
    case "swap":
      return { seat, t, do: "swap", to: raw.to };
    case "maxSwap":
      return { seat, phase: raw.phase, do: "maxSwap", to: raw.to };
    case "maxAttack":
    case "maxGuard":
    case "maxSpirit":
      return { seat, phase: raw.phase, turn: raw.turn, do: raw.do };
    default:
      return null;
  }
}
