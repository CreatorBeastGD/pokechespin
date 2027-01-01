"use client";

/** The end of a battle: what every trainer did, and the same lobby in the simulator. */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { BattleSetup, BattleState } from "../../../lib/multiplayer/types";
import { BattleTable } from "./battle-table";
import type { GameData } from "./data";
import { seatName } from "./setup";
import { clock } from "./styles";
// The simulator is this line and the one that uses it. Without them everything else stays as it is.
import { SimulatorBattle } from "./simulator";

type ResultProps = { setup: BattleSetup; state: BattleState; you: number; data: GameData; reopened: boolean; onAgain: (newSeed: boolean) => void; onLobby: () => void; onLeave: () => void };

export function Result({ setup, state, you, data, reopened, onAgain, onLobby, onLeave }: ResultProps) {
  const [asked, setAsked] = useState(false);
  const names = setup.seats.map((_, i) => seatName(setup, i, you));
  const won = state.stage === "won";
  const again = (newSeed: boolean) => {
    setAsked(true);
    onAgain(newSeed);
  };
  return (
    <div className="space-y-4">
      <div className="text-center">
        <h2 className="text-2xl font-bold" role="status">{won ? "You win!" : "The boss has won."}</h2>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <BattleTable title="Your battle" names={names} rows={state.seats}>
          {won ? "Won" : `Lost with ${state.boss.hp} HP left`} after {clock(state.t)}, {state.maxPhase} Max {state.maxPhase === 1 ? "phase" : "phases"}
        </BattleTable>
        <SimulatorBattle setup={setup} names={names} data={data} />
      </div>
      <p className="text-center text-sm text-muted-foreground">The time does not count the Max phases.</p>
      {reopened ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <p className="text-center sm:col-span-2" role="status">The others want to play again.</p>
          <Button className="h-12" onClick={onLobby}>Back to the room</Button>
          <Button className="h-12" variant="outline" onClick={onLeave}>Leave the room</Button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <Button className="h-12" disabled={asked} onClick={() => again(true)}>New battle</Button>
            <Button className="h-12" variant="outline" disabled={asked} onClick={() => again(false)}>The same battle again</Button>
            <Button className="h-12" variant="outline" onClick={onLeave}>Leave the room</Button>
          </div>
          <p className="text-center text-sm text-muted-foreground">In the same battle the boss attacks in the same order as before.</p>
        </>
      )}
    </div>
  );
}
