/** Looks that several parts of the page share. */
export const BOX = "rounded-xl border bg-card p-4 text-card-foreground shadow";
export const FIELD = "h-10 w-full min-w-0 rounded-md border border-gray-300 bg-white px-2 text-sm text-black dark:border-gray-700 dark:bg-gray-800 dark:text-white";

/** Minutes and seconds of a battle. */
export const clock = (ms: number) => {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};
