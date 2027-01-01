/**
 * Reads somebody's public Pokebox: the two profile requests this site has always made, without
 * sign-in, cookie or token. Of the answer only the Pokémon leave this file.
 */
import { PokebattlerError, readJson, sendPatiently } from "../pokebattler/client";
import { cleanOwner } from "./owner";

type Trainer = { name?: string; discordName?: string; userId?: number | string };

/** Nobody has this name or number, or several trainers have this name. */
export class OwnerError extends Error {
  readonly kind: "unknown" | "several";
  constructor(kind: "unknown" | "several") {
    super(kind === "unknown" ? "No Pokebattler trainer with this name or number." : "Several Pokebattler trainers have this name.");
    this.name = "OwnerError";
    this.kind = kind;
  }
}

export function isNumber(owner: string): boolean {
  return /^\d+$/.test(owner);
}

/**
 * The number of the trainer with exactly this name. The server also answers names that only begin
 * with it: those are other people.
 */
export function numberOf(name: string, trainers: Trainer[]): string {
  const same = (other?: string) => other?.trim().toLowerCase() === name.toLowerCase();
  const byName = trainers.filter((trainer) => same(trainer.name));
  const found = byName.length > 0 ? byName : trainers.filter((trainer) => same(trainer.discordName));
  const numbers = new Set(found.map((trainer) => String(trainer.userId ?? "")).filter(isNumber));
  if (numbers.size === 0) throw new OwnerError("unknown");
  if (numbers.size > 1) throw new OwnerError("several");
  return [...numbers][0];
}

export type BoxOptions = {
  signal?: AbortSignal;
  /** Told when the server is busy and the request waits. */
  onWait?: (seconds: number) => void;
};

/** The Pokémon as the server writes them (lib/pokebox/pokemon.ts reads them). */
export async function readBox(typed: string, options: BoxOptions = {}): Promise<unknown[]> {
  const owner = cleanOwner(typed);
  const signal = options.signal ?? new AbortController().signal;
  const get = async <T>(path: string): Promise<T> => {
    const response = await sendPatiently(path, {}, signal, options.onWait);
    if (response.status === 404) throw new OwnerError("unknown");
    return readJson<T>(response);
  };
  if (!owner) throw new OwnerError("unknown");
  let number = owner;
  if (!isNumber(owner)) {
    const { trainers } = await get<{ trainers?: Trainer[] }>(`profiles?search=${encodeURIComponent(owner)}&size=25`);
    number = numberOf(owner, Array.isArray(trainers) ? trainers : []);
  }
  const { pokemon } = await get<{ pokemon?: unknown[] }>(`profiles/${number}`);
  if (pokemon !== undefined && !Array.isArray(pokemon)) {
    throw new PokebattlerError("broken", "The answer of the Pokebattler server could not be read.");
  }
  return pokemon ?? [];
}
