"use client";

import Image from "next/image";
import { useEffect } from "react";
import { maxRanking, toOwnName, type MaxList, type MaxRankingInput, type RankedPokemon } from "../../lib/pokebattler";
import { ServerStatus } from "./engine";
import { Card, CardContent, CardDescription, CardHeader } from "./ui/card";
import { useServerQuestion } from "./use-engine";

const time = (ms: number) => (ms < 1000 ? `${Math.max(1, Math.round(ms))} ms` : `${(ms / 1000).toFixed(1)} s`);
const percent = (share: number) => `${Math.round(share * 100)}%`;

const LISTS: Record<MaxList, { title: string; measures: string; figures: [string, (p: RankedPokemon) => string][] }> = {
  attackers: {
    title: "Best Attackers",
    measures: "Ordered by the damage of the Max Moves per minute of a whole battle, not by the damage of one Max Move.",
    figures: [
      ["Max damage per minute", (p) => p.maxDamagePerMinute.toFixed(0)],
      ["Max energy per second", (p) => p.maxEnergyPerSecond.toFixed(2)],
    ],
  },
  tanks: {
    title: "Best Tanks",
    measures: "First those that stay on the field for at least 90% of the time until the boss enrages, then by surviving two Large attacks in a row and by the Max energy they charge.",
    figures: [
      ["On the field until enrage", (p) => percent(p.staysUntilEnrage)],
      ["Survives two Large attacks", (p) => percent(p.survivesTwoLarge)],
      ["Max energy per second", (p) => p.maxEnergyPerSecond.toFixed(2)],
    ],
  },
  chargers: {
    title: "Best Chargers",
    measures: "First those that survive two Large attacks in a row, then by the Max energy they charge. Without Max Mushroom.",
    figures: [
      ["Max energy per second", (p) => p.maxEnergyPerSecond.toFixed(2)],
      ["Survives two Large attacks", (p) => percent(p.survivesTwoLarge)],
    ],
  },
};

/** The Pokebattler server's list of the page's boss, shown next to this site's own list. */
export function MaxRankingBeside({ list, input, own, ownMs, showAll, chosenMoves = false, nameOf, imageOf, moveNameOf }: {
  list: MaxList;
  input: MaxRankingInput;
  /** This site's list in the order it is shown, to say where a Pokémon stands there. */
  own: { pokemon: { pokemonId: string } }[] | null;
  /** How long this site's list took in this browser. */
  ownMs?: number;
  showAll: boolean;
  /** This site's list is for two chosen moves of the boss. */
  chosenMoves?: boolean;
  nameOf: (pokemonId: string) => string;
  imageOf: (pokemonId: string) => string;
  moveNameOf: (moveId: string) => string;
}) {
  const { question, run } = useServerQuestion<{ ranking: RankedPokemon[]; ms: number }>(`maxRanking-${list}`);
  const { pokemonId, raidMode, weather, level, dynamaxCannon, pokebox } = input;
  const ask = () =>
    void run(async (options) => {
      const started = performance.now();
      const ranking = await maxRanking(list, { pokemonId, raidMode, weather, level, dynamaxCannon, pokebox }, options);
      return { ranking, ms: performance.now() - started };
    });
  useEffect(ask, [run, list, pokemonId, raidMode, weather, level, dynamaxCannon, pokebox]);

  const { title, measures, figures } = LISTS[list];
  const ranks = new Map((own ?? []).map((entry, i) => [entry.pokemon.pokemonId, i + 1]));
  const answer = question.status === "done" ? question.answer.ranking : [];
  return (
    <Card className="w-full">
      <CardHeader className="text-xl font-bold">{title}: Pokebattler server</CardHeader>
      <CardContent>
        <CardDescription className="space-y-3 mb-4">
          <span className="block">{measures}</span>
          {chosenMoves && <span className="block">This list is for all moves of the boss, not for the two chosen ones.</span>}
        </CardDescription>
        {question.status === "done" && (
          <p className="mb-4 text-xs">
            Time: {ownMs === undefined ? "" : `PokéChespin ${time(ownMs)} in this browser, `}Pokebattler server {time(question.answer.ms)} with the network (calculated in advance).
          </p>
        )}
        <ServerStatus question={question} onRetry={ask} />
        <ol className="space-y-4">
          {(showAll ? answer : answer.slice(0, 5)).map((p) => {
            const ownRank = ranks.get(toOwnName(p.pokemonId));
            return (
              <li key={p.pokemonId} className="rounded-xl border p-4 flex flex-row items-center gap-4">
                <Image unoptimized src={imageOf(p.pokemonId)} alt="" width={64} height={64} style={{ objectFit: "scale-down", width: "64px", height: "64px" }} />
                <div className="w-full space-y-1 text-sm">
                  <div className="flex flex-row justify-between gap-4">
                    <h3 className="font-bold text-base">{nameOf(p.pokemonId)}</h3>
                    <span className="italic textgray">#{p.rank}</span>
                  </div>
                  <p className="text-xs italic">w/ {moveNameOf(p.fastMove)}{p.chargedMove ? ` and ${moveNameOf(p.chargedMove)}` : ""}</p>
                  <dl>
                    {figures.map(([label, value]) => (
                      <div key={label} className="flex flex-row justify-between gap-4">
                        <dt className="font-bold">{label}</dt>
                        <dd>{value(p)}</dd>
                      </div>
                    ))}
                    <div className="flex flex-row justify-between gap-4">
                      <dt>In the PokéChespin list</dt>
                      <dd>{ownRank ? `#${ownRank}` : "not listed"}</dd>
                    </div>
                  </dl>
                </div>
              </li>
            );
          })}
        </ol>
      </CardContent>
    </Card>
  );
}
