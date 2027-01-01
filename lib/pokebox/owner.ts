/**
 * Whose Pokebox this browser opens: the Pokebattler name or number the visitor typed. It is kept in
 * this browser only, in the setting PokéChespin already had.
 */

const STORAGE_KEY = "pokeboxId";
const ADDRESS_KEY = "pokebox";
const CHANGED = "pokeboxOwnerChanged";

/** What was typed, without spaces around it. `""` is nobody. */
export function cleanOwner(typed: string | null | undefined): string {
  const owner = (typed ?? "").trim();
  return owner === "null" || owner === "undefined" ? "" : owner;
}

export function readOwner(): string {
  return cleanOwner(localStorage.getItem(STORAGE_KEY));
}

/** Remembers the owner; `""` forgets it. */
export function saveOwner(owner: string): void {
  const next = cleanOwner(owner);
  if (next) localStorage.setItem(STORAGE_KEY, next);
  else localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(CHANGED));
}

/** Tells `listener` the owner now and after every change. Returns the way to stop it. */
export function watchOwner(listener: (owner: string) => void): () => void {
  const update = () => listener(readOwner());
  update();
  window.addEventListener(CHANGED, update);
  window.addEventListener("storage", update);
  return () => {
    window.removeEventListener(CHANGED, update);
    window.removeEventListener("storage", update);
  };
}

/**
 * `?pokebox=<number>`, the link Pokebattler's own Pokebox can use. `query` comes back without it;
 * `owner` is `null` when it is missing or not a number.
 */
export function ownerFromQuery(query: string): { owner: string | null; query: string } {
  const params = new URLSearchParams(query);
  const asked = params.get(ADDRESS_KEY);
  if (asked === null) return { owner: null, query };
  params.delete(ADDRESS_KEY);
  const rest = params.toString();
  return { owner: /^\d{1,18}$/.test(asked) ? asked : null, query: rest ? `?${rest}` : "" };
}

/** Remembers the owner named in the address and takes it out of the address. */
export function takeOwnerFromAddress(): void {
  const { pathname, search, hash } = window.location;
  const { owner, query } = ownerFromQuery(search);
  if (query === search) return;
  window.history.replaceState(window.history.state, "", pathname + query + hash);
  if (owner) saveOwner(owner);
}
