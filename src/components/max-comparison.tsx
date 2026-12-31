"use client";

import { useEffect, useState } from "react";
import {
  fullHp, maxFromPage, maxSettingNotes, ownBoss, ownMaxSummary, simulateMax,
  type MaxAnswer, type MaxPage, type MaxSummary,
} from "../../lib/pokebattler";
import { PoGoAPI } from "../../lib/PoGoAPI";
import { EngineComparison, ServerStatus } from "./engine";
import { WatchBattle } from "./watch-battle";
import { usePieceView, useServerQuestion } from "./use-engine";

type OwnResult = Parameters<typeof ownMaxSummary>[0];

/**
 * The server's part of the Max battle simulation. PokéChespin's own result is the one on the page;
 * `start` asks the server at the same time, `showOwn` takes the numbers of the page's own battle, and
 * `box` shows both next to each other. A failure of the server is only a note.
 */
export function useMaxComparison(page: MaxPage, bossTitle: string, allEnglishText: any) {
  const view = usePieceView("maxBattle");
  const { question, run, reset } = useServerQuestion<MaxAnswer>("max");
  const [own, setOwn] = useState<MaxSummary | null>(null);

  const forget = () => {
    reset();
    setOwn(null);
  };

  const ask = () =>
    run(async (options) => {
      const [types, moves] = await Promise.all([PoGoAPI.getTypes(), PoGoAPI.getAllMovesPB()]);
      return simulateMax(maxFromPage(page, { types, moves }), options);
    });

  const start = () => {
    setOwn(null);
    if (view !== "off") void ask();
  };

  const showOwn = (result: OwnResult, types: any[], calculationMs: number) => {
    if (view !== "off") setOwn({ ...ownMaxSummary(result, ownBoss(page, types).hp, page.raidMode), calculationMs });
  };

  const settings = JSON.stringify([page.weather, page.customBossHP, page.customBossCPM, page.customBossAtkMult, page.customEnergyGainMult, page.helperBonus, page.friendship, page.prioritiseEnergy, page.advEffect, page.strategy, page.shroom]);
  // Another battle than the one that was calculated.
  useEffect(forget, [
    page.attacker, page.defender, page.quickMove, page.chargedMove, page.secondChargedMove, page.attackerStats, page.maxMoves,
    page.largeAttack, page.targetAttack, page.raidMode, settings,
  ]);

  const server = question.status === "done" ? question.answer : null;
  const results = [own, server].filter((s): s is MaxSummary => s !== null);
  const box = view === "off" || !own ? null : (
    <>
      <ServerStatus question={question} onRetry={ask} />
      <EngineComparison
        results={results}
        notes={server ? [
          `Max phases: ${own.maxPhases} on PokéChespin, ${server.maxPhases} in a typical battle on Pokebattler. The time does not count them on either side.`,
          "Fainted Pokémon are those of member 1.",
          "PokéChespin plays one random battle each time, so its numbers change a little with every simulation.",
          ...server.notes,
          ...maxSettingNotes(page),
        ] : []}
      />
      {server?.battle && (
        <WatchBattle
          battle={{ ...server.battle, hp: page.attacker.map((team, i) => fullHp(team, page.attackerStats[i])) }}
          boss={page.defender}
          bossTitle={bossTitle}
          allEnglishText={allEnglishText}
        />
      )}
    </>
  );
  return { start, showOwn, box };
}
