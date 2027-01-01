/** The room sends only what is different. Lists keep their length during a battle, so an index is enough. */
import type { Change } from "./types";

const isBranch = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

/** What has to be changed in `before` to get `after`; undefined when nothing has. */
export function changeBetween<T>(before: T, after: T): Change<T> | undefined {
  if (Object.is(before, after)) return undefined;
  if (!isBranch(before) || !isBranch(after)) return after as Change<T>;
  const change: Record<string, unknown> = {};
  for (const key of Object.keys(after)) {
    const inner = changeBetween(before[key], after[key]);
    if (inner !== undefined) change[key] = inner;
  }
  return Object.keys(change).length ? (change as Change<T>) : undefined;
}

/** The state after a "change" message. `before` stays as it is. */
export function applyChange<T>(before: T, change: Change<T> | undefined): T {
  if (change === undefined) return before;
  if (!isBranch(before) || !isBranch(change)) return change as T;
  const after: any = Array.isArray(before) ? [...before] : { ...before };
  for (const key of Object.keys(change)) after[key] = applyChange(after[key], (change as any)[key]);
  return after;
}
