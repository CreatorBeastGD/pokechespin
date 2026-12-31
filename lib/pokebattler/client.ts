/**
 * The connection to the Pokebattler server. The browser calls its public API directly.
 *
 * Polite by design: one request at a time per kind of question, the older one is cancelled; answers
 * are kept in memory; when the server is busy it is asked again only after the time it names, and
 * only a few times.
 */

const DEFAULT_URL = "https://fight.pokebattler.com/";

/** The server's address, with a slash at its end. The build setting is the one this site already has. */
export function serverUrl(): string {
  const url = process.env.NEXT_PUBLIC_POKEBATTLER_API || DEFAULT_URL;
  return url.endsWith("/") ? url : `${url}/`;
}

export type FailureKind = "busy" | "offline" | "refused" | "broken";

/** No answer. `message` is written for the player. */
export class PokebattlerError extends Error {
  readonly kind: FailureKind;
  constructor(kind: FailureKind, message: string) {
    super(message);
    this.name = "PokebattlerError";
    this.kind = kind;
  }
}

/** Too many requests, or the server or the network in front of it has no room or no time now. */
const BUSY = new Set([429, 502, 503, 504, 520, 522, 524]);
const REQUEST_TIMEOUT_MS = 25_000;
/** Waiting times when the server does not name one. Their number is also the number of repeats. */
const BACKOFF_MS = [2_000, 4_000, 8_000, 16_000];
/** Longer than this and the player is told instead of waiting. */
const LONGEST_WAIT_MS = 60_000;
const ANSWERS_KEPT = 60;

const answers = new Map<string, unknown>();
const running = new Map<string, AbortController>();

export type AskOptions = {
  /** Questions of the same kind replace each other: a new one cancels the one before. */
  kind: string;
  signal?: AbortSignal;
  /** Told when the server is busy and the question waits. */
  onWait?: (seconds: number) => void;
};

/** True for a question that was cancelled, by the player or by a newer one. Not a failure to show. */
export function isCancelled(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

function cancelled(): DOMException {
  return new DOMException("Cancelled", "AbortError");
}

export function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(cancelled());
    const stop = () => {
      clearTimeout(timer);
      reject(cancelled());
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", stop);
      resolve();
    }, ms);
    signal.addEventListener("abort", stop, { once: true });
  });
}

/** `Retry-After` in milliseconds: seconds or a date. `null` when it is missing or unreadable. */
export function retryAfterMs(header: string | null, now = Date.now()): number | null {
  if (!header) return null;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(header);
  return Number.isNaN(date) ? null : Math.max(0, date - now);
}

/** One request with a time limit. Network failures become a `PokebattlerError`. */
export async function send(path: string, init: RequestInit, signal: AbortSignal): Promise<Response> {
  const limit = new AbortController();
  const stop = () => limit.abort();
  if (signal.aborted) throw cancelled();
  signal.addEventListener("abort", stop, { once: true });
  const timer = setTimeout(stop, REQUEST_TIMEOUT_MS);
  try {
    return await fetch(new URL(path, serverUrl()), { ...init, signal: limit.signal, credentials: "omit" });
  } catch {
    if (signal.aborted) throw cancelled();
    if (limit.signal.aborted) throw new PokebattlerError("busy", "The Pokebattler server took too long to answer.");
    throw new PokebattlerError("offline", "The Pokebattler server cannot be reached.");
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", stop);
  }
}

/** Sends until the server is not busy, waiting as long as it asks. */
export async function sendPatiently(path: string, init: RequestInit, signal: AbortSignal, onWait?: (seconds: number) => void): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const response = await send(path, init, signal);
    if (!BUSY.has(response.status)) return response;
    const pause = Math.max(retryAfterMs(response.headers.get("Retry-After")) ?? 0, BACKOFF_MS[attempt] ?? 0);
    if (attempt >= BACKOFF_MS.length || pause > LONGEST_WAIT_MS) {
      throw new PokebattlerError("busy", "The Pokebattler server is busy right now.");
    }
    onWait?.(Math.ceil(pause / 1000));
    await wait(pause, signal);
  }
}

export async function readJson<T>(response: Response): Promise<T> {
  if (response.status === 401 || response.status === 403) {
    throw new PokebattlerError("refused", "The Pokebattler server answers this only to signed-in players.");
  }
  if (response.status >= 400 && response.status < 500) {
    throw new PokebattlerError("refused", "The Pokebattler server does not accept this combination.");
  }
  if (!response.ok) throw new PokebattlerError("broken", "The Pokebattler server had a problem with this request.");
  try {
    return (await response.json()) as T;
  } catch {
    throw new PokebattlerError("broken", "The answer of the Pokebattler server could not be read.");
  }
}

/**
 * How long the server took for the question that began at `start` (performance.now()), with the way
 * there and back. The browser notes when an answer has arrived; reading the clock here would add the
 * time in which the page itself was busy with the other calculation.
 */
export function answerTime(path: string, start: number): number {
  const url = new URL(path, serverUrl()).href;
  const entry = performance.getEntriesByName(url, "resource").at(-1) as PerformanceResourceTiming | undefined;
  return entry && entry.startTime >= start && entry.responseEnd > 0 ? entry.responseEnd - entry.startTime : performance.now() - start;
}

function keep(key: string, answer: unknown) {
  answers.delete(key);
  answers.set(key, answer);
  if (answers.size > ANSWERS_KEPT) answers.delete(answers.keys().next().value as string);
}

/**
 * Asks a question once: from memory when it was answered before, otherwise with `run`. `key` is
 * everything that decides the answer.
 */
export async function ask<T>(key: string, options: AskOptions, run: (signal: AbortSignal) => Promise<T>): Promise<T> {
  running.get(options.kind)?.abort();
  running.delete(options.kind);
  if (answers.has(key)) {
    const known = answers.get(key) as T;
    keep(key, known);
    return known;
  }
  const own = new AbortController();
  const stop = () => own.abort();
  if (options.signal?.aborted) throw cancelled();
  options.signal?.addEventListener("abort", stop, { once: true });
  running.set(options.kind, own);
  try {
    const answer = await run(own.signal);
    if (own.signal.aborted) throw cancelled();
    keep(key, answer);
    return answer;
  } finally {
    options.signal?.removeEventListener("abort", stop);
    if (running.get(options.kind) === own) running.delete(options.kind);
  }
}

/** Stops the running question of this kind, if there is one. */
export function cancel(kind: string): void {
  running.get(kind)?.abort();
}

/** For tests. */
export function forgetAnswers(): void {
  answers.clear();
}
