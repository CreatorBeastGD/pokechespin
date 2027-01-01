"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PokebattlerError, UnsupportedError, cancel, isCancelled, stateOf, type AskOptions, type Engine, type Piece } from "../../lib/pokebattler";

const STORAGE_KEY = "simulationEngine";
const CHANGED = "simulationEngineChanged";
const DEFAULT_ENGINE: Engine = "pokebattler";

function readEngine(): Engine {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved === "pokebattler" || saved === "pokechespin" ? saved : DEFAULT_ENGINE;
}

/** Who calculates the pieces that are "default" (lib/pokebattler/pieces.ts). Remembered in this browser. */
export function useEngine(): [Engine, (engine: Engine) => void] {
  const [engine, setEngine] = useState<Engine>(DEFAULT_ENGINE);
  useEffect(() => {
    const update = () => setEngine(readEngine());
    update();
    window.addEventListener(CHANGED, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(CHANGED, update);
      window.removeEventListener("storage", update);
    };
  }, []);
  const choose = useCallback((next: Engine) => {
    localStorage.setItem(STORAGE_KEY, next);
    window.dispatchEvent(new Event(CHANGED));
  }, []);
  return [engine, choose];
}

/** How one piece is shown: the player's choice counts only when the server is its default. */
export function usePieceView(piece: Piece): "off" | "beside" | Engine {
  const [engine] = useEngine();
  const state = stateOf(piece);
  return state === "default" ? engine : state;
}

export type ServerQuestion<T> =
  | { status: "idle" }
  | { status: "running"; waitSeconds: number | null }
  | { status: "done"; answer: T }
  /** The server cannot answer this: `unsupported`. It did not answer: `failed`. */
  | { status: "unsupported" | "failed"; message: string };

/**
 * One question to the Pokebattler server at a time. `run` starts it and gives the answer, or `null`
 * when there is none; `reset` stops it and forgets what is shown.
 */
export function useServerQuestion<T>(kind: string) {
  const [question, setQuestion] = useState<ServerQuestion<T>>({ status: "idle" });
  const latest = useRef(0);

  const reset = useCallback(() => {
    latest.current += 1;
    cancel(kind);
    setQuestion({ status: "idle" });
  }, [kind]);

  const run = useCallback(
    async (start: (options: AskOptions) => Promise<T>): Promise<T | null> => {
      const mine = ++latest.current;
      const show = (next: ServerQuestion<T>) => {
        if (mine === latest.current) setQuestion(next);
      };
      show({ status: "running", waitSeconds: null });
      try {
        const answer = await start({ kind, onWait: (waitSeconds) => show({ status: "running", waitSeconds }) });
        show({ status: "done", answer });
        return mine === latest.current ? answer : null;
      } catch (error) {
        if (isCancelled(error)) return null;
        if (error instanceof UnsupportedError) {
          show({ status: "unsupported", message: error.message });
        } else {
          if (!(error instanceof PokebattlerError)) console.error(error);
          show({ status: "failed", message: error instanceof PokebattlerError ? error.message : "The answer of the Pokebattler server could not be used." });
        }
        return null;
      }
    },
    [kind],
  );

  useEffect(() => () => cancel(kind), [kind]);

  return { question, run, reset };
}
