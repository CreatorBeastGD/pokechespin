"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/navbar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import CalculateButtonRealtimeDynamax from "@/components/calculate-button-realtime-dynamax";
import { PoGoAPI } from "../../../lib/PoGoAPI";

type DynamaxPlayerConfig = {
  attacker: any[];
  defender: any;
  quickMove: any[];
  chargedMove: any[];
  secondChargedMove: any[];
  largeAttack: any;
  targetAttack: any;
  attackerStats: any[][];
  defenderStats: any[];
  raidMode: string;
  weather: string;
  maxMoves: any[][];
  types: any;
  allMoves: any;
  allEnglishText: any;
  imageLinks: any;
};

export default function DynamaxPlayerClient() {
  const searchParams = useSearchParams();
  const [config, setConfig] = useState<DynamaxPlayerConfig | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadConfig = async () => {
      try {
        const [pokemonList, allMoves, allEnglishText, types, imageLinks] = await Promise.all([
          PoGoAPI.getAllPokemonPB(),
          PoGoAPI.getAllMovesPB(),
          PoGoAPI.getAllEnglishNamesPB(),
          PoGoAPI.getTypes(),
          PoGoAPI.getAllPokemonImagesPB(),
        ]);
        PoGoAPI.customMoveFixer(pokemonList, allMoves);

        const raidMode = searchParams.get("raid_mode") || searchParams.get("raidMode");
        const defenderId = searchParams.get("defender");
        const defenderFastMoveId = searchParams.get("defender_fast_attack");
        const defenderChargedMoveId = searchParams.get("defender_cinematic_attack");
        if (!raidMode || !defenderId || !defenderFastMoveId || !defenderChargedMoveId) {
          throw new Error("Open this page from the Max Battle setup after selecting the boss and its moves.");
        }

        const defender = PoGoAPI.getPokemonPBByID(defenderId, pokemonList)[0];
        const largeAttack = PoGoAPI.getMovePBByID(defenderFastMoveId, allMoves);
        const targetAttack = PoGoAPI.getMovePBByID(defenderChargedMoveId, allMoves);
        if (!defender || !largeAttack || !targetAttack) {
          throw new Error("The selected Max Battle boss or its moves could not be loaded.");
        }

        const attacker: any[] = [];
        const quickMove: any[] = [];
        const chargedMove: any[] = [];
        const secondChargedMove: any[] = [];
        const attackerStats: any[][] = [];
        const maxMoves: any[][] = [];

        for (let slot = 1; slot <= 3; slot++) {
          const suffix = `1${slot}`;
          const pokemonId = searchParams.get(`attacker${suffix}`);
          const quickMoveId = searchParams.get(`attacker_fast_attack${suffix}`);
          const chargedMoveId = searchParams.get(`attacker_cinematic_attack${suffix}`);
          if (!pokemonId || !quickMoveId || !chargedMoveId) {
            throw new Error(`Select a Pokémon and its fast and charged moves in slot ${slot} before starting.`);
          }

          const pokemon = PoGoAPI.getPokemonPBByID(pokemonId, pokemonList)[0];
          const fastMove = PoGoAPI.getMovePBByID(quickMoveId, allMoves);
          const charged = PoGoAPI.getMovePBByID(chargedMoveId, allMoves);
          const secondChargedId = searchParams.get(`attacker_cinematic_attack${suffix}_2`);
          const secondCharged = secondChargedId
            ? PoGoAPI.getMovePBByID(secondChargedId, allMoves)
            : null;
          if (!pokemon || !fastMove || !charged || (secondChargedId && !secondCharged)) {
            throw new Error(`The Pokémon or moves in slot ${slot} could not be loaded.`);
          }

          attacker.push(pokemon);
          quickMove.push(fastMove);
          chargedMove.push(charged);
          secondChargedMove.push(secondCharged);
          attackerStats.push(
            searchParams.get(`attacker_stats${suffix}`)?.split(",").map(Number) || [50, 15, 15, 15]
          );
          maxMoves.push(
            searchParams.get(`attacker_max_moves${suffix}`)?.split(",").map(Number) || [1, 0, 0]
          );
        }

        if (cancelled) return;
        setConfig({
          attacker,
          defender,
          quickMove,
          chargedMove,
          secondChargedMove,
          largeAttack,
          targetAttack,
          attackerStats,
          defenderStats: searchParams.get("defender_stats")?.split(",").map(Number) || [40, 15, 15, 15],
          raidMode,
          weather: searchParams.get("weather") || "EXTREME",
          maxMoves,
          types,
          allMoves,
          allEnglishText,
          imageLinks,
        });
        setError(null);
      } catch (loadError) {
        if (!cancelled) {
          setConfig(null);
          setError(loadError instanceof Error ? loadError.message : "Could not load the Max Battle setup.");
        }
      }
    };

    loadConfig();
    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  return (
    <main className="min-h-screen">
      <Navbar />
      <div className="mx-auto max-w-3xl px-4 py-6">
        <Link href={`/dynamax?${searchParams.toString()}`} className="text-sm text-primary underline">
          Back to Max Battle setup
        </Link>
        {error ? (
          <Card className="mt-4">
            <CardHeader>
              <CardTitle>Unable to start Max Battle</CardTitle>
              <CardDescription>{error}</CardDescription>
            </CardHeader>
            <CardContent>
              <Link href={`/dynamax?${searchParams.toString()}`} className="text-sm text-primary underline">
                Return to setup
              </Link>
            </CardContent>
          </Card>
        ) : config ? (
          <CalculateButtonRealtimeDynamax {...config} />
        ) : (
          <p className="mt-6 text-sm">Loading Max Battle setup…</p>
        )}
      </div>
    </main>
  );
}
