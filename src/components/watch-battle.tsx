"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Play } from "lucide-react";
import type { PlayedBattle } from "../../lib/pokebattler";

export type WatchBattleProps = {
  /** The typical battle of an answer. Nothing is asked again. */
  battle: PlayedBattle;
  /** The boss as the page has it, for its name and colours. */
  boss: { pokemonId: string; type: string; type2?: string };
  /** For example "Tier 5 Raid Boss". */
  bossTitle: string;
  allEnglishText: any;
};

// Only loaded when somebody opens it.
const BattlePlayer = dynamic(() => import("./battle-player"), { ssr: false });

/** Opens the realtime player with a battle that the Pokebattler server has played. */
export function WatchBattle(props: WatchBattleProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-gray-400 px-3 py-3 text-sm font-semibold"
        onClick={() => setOpen(true)}
      >
        <Play className="h-4 w-4" aria-hidden="true" />
        <span>
          Watch this battle in real time
          <span className="block text-xs font-normal">One typical battle of the Pokebattler server</span>
        </span>
      </button>
      {open && <BattlePlayer {...props} onClose={() => setOpen(false)} />}
    </>
  );
}
