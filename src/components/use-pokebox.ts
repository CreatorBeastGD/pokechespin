"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { PokebattlerError, isCancelled } from "../../lib/pokebattler/client";
import { readBox } from "../../lib/pokebox/box";
import { takeOwnerFromAddress, watchOwner } from "../../lib/pokebox/owner";
import { readPokemonList, type BoxPokemon } from "../../lib/pokebox/pokemon";

/** The remembered name or number, `""` when there is none. */
export function useOwner(): string {
  const [owner, setOwner] = useState("");
  useLayoutEffect(() => watchOwner(setOwner), []);
  return owner;
}

/** On every page: `?pokebox=<number>` is remembered and leaves the address before the page reads it. */
export function PokeboxFromAddress(): null {
  useLayoutEffect(takeOwnerFromAddress, []);
  return null;
}

export type BoxState =
  | { status: "loading"; waitSeconds: number | null }
  | { status: "ready"; pokemon: BoxPokemon[] }
  | { status: "failed"; error: unknown; busy: boolean };

/** The last Pokebox, until the page is closed: every slot opens it and it is asked for once. */
let last: { owner: string; pokemon: BoxPokemon[] } | null = null;

export function useBox(owner: string): { state: BoxState; retry: () => void } {
  const [state, setState] = useState<BoxState>({ status: "loading", waitSeconds: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!owner) return;
    if (last?.owner === owner) {
      setState({ status: "ready", pokemon: last.pokemon });
      return;
    }
    const stop = new AbortController();
    setState({ status: "loading", waitSeconds: null });
    readBox(owner, { signal: stop.signal, onWait: (waitSeconds) => setState({ status: "loading", waitSeconds }) })
      .then((entries) => {
        if (stop.signal.aborted) return;
        const pokemon = readPokemonList(entries);
        last = { owner, pokemon };
        setState({ status: "ready", pokemon });
      })
      .catch((error) => {
        if (stop.signal.aborted || isCancelled(error)) return;
        setState({ status: "failed", error, busy: error instanceof PokebattlerError && error.kind === "busy" });
      });
    return () => stop.abort();
  }, [owner, attempt]);

  const retry = useCallback(() => {
    last = null;
    setAttempt((before) => before + 1);
  }, []);
  return { state, retry };
}
