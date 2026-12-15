"use client";
"strict mode";

import { Fragment, useState, useEffect } from "react";
import { PoGoAPI } from "../../lib/PoGoAPI";
import { Button } from "./ui/button";
import { Badge } from "@/components/ui/badge"
import { CardHeader, Card, CardTitle, CardContent, CardDescription } from "./ui/card";
import { Progress } from "./ui/progress";
import { Slider } from "./ui/slider";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Calculator } from "../../lib/calculations";
import { Switch } from "./ui/switch";
import Image from "next/image";
import { Separator } from "@/components/ui/separator"
import { RaidStatus } from "./RaidStatus";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "./ui/chart";
import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts";
import { ClickSparkWithProps } from "./calculate-button-turn-based-click-spark";

const cloneRaidStatus = (status: RaidStatus | null): RaidStatus | null => {
  if (!status) return null;

  const data = Object.fromEntries(
    Object.entries(status).filter(([, value]) => typeof value !== "function")
  );

  return Object.assign(
    Object.create(Object.getPrototypeOf(status)),
    structuredClone(data),
  ) as RaidStatus;
};

export default function CalculateButtonSimulateTurnBased({
  attacker,
  defender,
  quickMove,
  chargedMove,
  secondChargedMove,
  defenderQuickMove,
  defenderChargedMove,
  attackerStats,
  defenderStats,
  raidMode,
  bonusAttacker,
  bonusDefender,
  allEnglishText,
  weather,
  types,
  allMoves,
  advenEffect
}: {
  attacker: any;
  defender: any;
  quickMove: any;
  chargedMove: any;
  secondChargedMove: any;
  defenderQuickMove: any;
  defenderChargedMove: any;
  attackerStats: any;
  defenderStats: any;
  raidMode: string;
  bonusAttacker: any;
  bonusDefender: any;
  allEnglishText: any;
  weather: any;
  types: any;
  allMoves: any;
  advenEffect: string;
}) {
  
  const searchParams = useSearchParams();

  const [startedSim, setStartedSim] = useState<boolean>(false);
  
  const [gameStatus, setGameStatus] = useState<RaidStatus | null>(null);
  const [showDPS, setShowDPS] = useState<boolean>(false);
  const [showHP, setShowHP] = useState<boolean>(false);
  const [customChargedMoveChance, setCustomChargedMoveChance] = useState<boolean>(false);

  const [energyResolveBug, setEnergyResolveBug] = useState<boolean>(searchParams.get("energy_resolve_bug") === "true");
  const [relobbyTime, setRelobbyTime] = useState<number>(parseInt(searchParams.get("relobby_time") ?? "8"));

  const [relobbyConfirmation, setRelobbyConfirmation] = useState<boolean>(false);
  const [showCard, setShowCard] = useState<boolean>(true);
  const [showSummary, setShowSummary] = useState<boolean>(false);
  const [range, setRange] = useState<[number, number]>([0, 0]);
  const [showSparks, setShowSparks] = useState<boolean>(true);
  const [darkMode, setDarkMode] = useState<boolean>(false);

  const [previousSteps, setPreviousSteps] = useState<(RaidStatus|null)[]>([]);

  const simulationChartConfig = {
    currentDPS1: {
      label: "Current DPS",
      color: "#2563eb",
    },currentDPS2: {
      label: "Current DPS",
      color: "#43eb25",
    },currentDPS3: {
      label: "Current DPS",
      color: "#d4eb25",
    },currentDPS4: {
      label: "Current DPS",
      color: "#eb2525",
    },currentDPS5: {
      label: "Current DPS",
      color: "#eb25e8",
    },currentDPS6: {
      label: "Current DPS",
      color: "#25e5eb",
    },
  } satisfies ChartConfig;
  const simulationChartColors = Object.values(simulationChartConfig).map(({ color }) => color);

  useEffect(() => {
    setStartedSim(false);
    setGameStatus(null);
    setRelobbyConfirmation(false);
    setShowCard(false );
    setShowSummary(false);
    setRange([0, 0]);

    //console.log("Changed dependencies")

  }, [relobbyTime, energyResolveBug, attacker, defender, quickMove, chargedMove, bonusAttacker, bonusDefender, attackerStats, defenderStats, raidMode, defenderQuickMove, defenderChargedMove, advenEffect]);

  useEffect(() => {
    setEnergyResolveBug(searchParams.get("energy_resolve_bug") === "true");
    if (typeof window === "undefined") return;
    setShowSparks(window.localStorage.getItem("showSparkOnClickSimulation") === "true");
    setDarkMode(window.localStorage.getItem("darkMode") === "true");
    setShowDPS(window.localStorage.getItem("showDPSOnSoloRaid") === "true");
    setShowHP(window.localStorage.getItem("showHPOnSoloRaid") === "true");
    setCustomChargedMoveChance(window.localStorage.getItem("customChargedMoveChance") === "true");
  }, []);

  const getHealthBarColor = (healthPercent: number) => {
    if (healthPercent >= 50) {
      return "bg-green-500";
    } else if (healthPercent >= 25) {
      return "bg-yellow-500";
    } else {
      return "bg-red-500";
    }
  }

  const startSimulation = async () => {
    if (!attacker || !defender || !quickMove || !chargedMove || !defenderQuickMove || !defenderChargedMove) return;
    for (let i = 0; i < attacker.length; i++) {
      if (!attacker[i] || !quickMove[i] || !chargedMove[i]) return;
    }
    if (!raidMode || raidMode === "normal" || raidMode === "") return;
    
    setStartedSim(true);

    const initGameStatus = PoGoAPI.TurnBasedSimulatorAllyTurnRaid(
        attacker,
        defender,
        quickMove,
        chargedMove,
        secondChargedMove,
        defenderQuickMove,
        defenderChargedMove,
        attackerStats,
        bonusAttacker,
        bonusDefender,
        raidMode,
        weather,
        advenEffect,
        "init",
        null,
        types,
        allMoves,
        relobbyTime,
        energyResolveBug
      )

    setGameStatus(
      initGameStatus
    );

    setPreviousSteps([]);

  };

  const getIndexOrMax = (index: number, list: any[]): number => {
    if (index >= list.length) {
      return list.length - 1;
    } else {
      return index;
    }
  }

  const SendMessage = async (message: string) => {
    if (((message === "charged" && gameStatus!.allyEnergy[gameStatus!.activeAllyIndex] < -chargedMove[gameStatus!.activeAllyIndex].energyDelta) || (message === "charged2" && gameStatus!.allyEnergy[gameStatus!.activeAllyIndex] < -secondChargedMove[gameStatus!.activeAllyIndex].energyDelta)) ) return;
    //console.log(raidMode)  
    setRelobbyConfirmation(false);

    const prevGameStatus = cloneRaidStatus(gameStatus);
    
    const newState = PoGoAPI.TurnBasedSimulatorAllyTurnRaid(
        attacker,
        defender,
        quickMove,
        chargedMove,
        secondChargedMove,
        defenderQuickMove,
        defenderChargedMove,
        attackerStats,
        bonusAttacker,
        bonusDefender,
        raidMode,
        weather,
        advenEffect,
        message,
        gameStatus,
        types,
        allMoves,
        relobbyTime,
        energyResolveBug
      )

      setPreviousSteps((prev) => [...prev, prevGameStatus].slice(-20));
      
      setGameStatus(newState);
  }

  const handleSwitch = (checked: boolean, handle: any) => {
    handle(checked);
    if (checked) {
      const newSearchParams = new URLSearchParams(window.location.search);
      newSearchParams.set("energy_resolve_bug", "true");
      PoGoAPI.updateSearchParams(newSearchParams);
    } else {
      const newSearchParams = new URLSearchParams(window.location.search);
      newSearchParams.set("energy_resolve_bug", "false");
      PoGoAPI.updateSearchParams(newSearchParams);
    }
  }

  const handleRelobbyTime = (value: number) => {
    setRelobbyTime(value);
    const newSearchParams = new URLSearchParams(window.location.search);
    newSearchParams.set("relobby_time", value.toString());
    PoGoAPI.updateSearchParams(newSearchParams);
  }

  const simulationWon = Boolean(
    gameStatus &&
    gameStatus.enemyPokemonDamage >= gameStatus.enemyPokemonMaxHealth &&
    !gameStatus.timeout
  );
  const raidTime = PoGoAPI.getRaidTime(raidMode);
  const requiredDPS = gameStatus && raidTime > 0
    ? gameStatus.enemyPokemonMaxHealth / raidTime
    : 0;

  const simulationChartData = [...(gameStatus?.simulationLog ?? [])].map((logEntry) => ({
    ...logEntry,
    currentDPS: Number.isFinite(logEntry.currentDPS) ? logEntry.currentDPS : null,
  }));
  const slicedSimulationChartData = simulationChartData.slice(range[0], range[1]).map((logEntry, index, logs) => {
    return {
      turn: logEntry.turn,
      activeAllyIndex: logEntry.activeAllyIndex,
      activeAllyName: attacker[logEntry.activeAllyIndex]
        ? PoGoAPI.getPokemonNamePB(attacker[logEntry.activeAllyIndex].pokemonId, allEnglishText)
        : "Unknown Pokémon",
      isRelobbying: logEntry.isRelobbying,
      allyHP: logEntry.allyHP,
      allyEnergy: logEntry.allyEnergy,
      enemyHP: logEntry.enemyHP,
      hasUsedChargedMove: logEntry.hasUsedChargedMove,
      isVictory: simulationWon && index === logs.length - 1,
      currentDPS1: logEntry.activeAllyIndex === 0 ? logEntry.currentDPS : null,
      currentDPS2: logEntry.activeAllyIndex === 1 ? logEntry.currentDPS : null,
      currentDPS3: logEntry.activeAllyIndex === 2 ? logEntry.currentDPS : null,
      currentDPS4: logEntry.activeAllyIndex === 3 ? logEntry.currentDPS : null,
      currentDPS5: logEntry.activeAllyIndex === 4 ? logEntry.currentDPS : null,
      currentDPS6: logEntry.activeAllyIndex === 5 ? logEntry.currentDPS : null,
      allyMessage: logEntry.allyMessage,
    };
  });
  const chartData = range[1] > range[0]
    ? slicedSimulationChartData
    : simulationChartData.map((logEntry) => ({
        ...logEntry,
        currentDPS1: logEntry.activeAllyIndex === 0 ? logEntry.currentDPS : null,
        currentDPS2: logEntry.activeAllyIndex === 1 ? logEntry.currentDPS : null,
        currentDPS3: logEntry.activeAllyIndex === 2 ? logEntry.currentDPS : null,
        currentDPS4: logEntry.activeAllyIndex === 3 ? logEntry.currentDPS : null,
        currentDPS5: logEntry.activeAllyIndex === 4 ? logEntry.currentDPS : null,
        currentDPS6: logEntry.activeAllyIndex === 5 ? logEntry.currentDPS : null,
      }));

  const renderChargedMoveDot = (props: any) => {
    const hasValue = props.value !== null && props.value !== undefined;

    if (props.payload?.isVictory && hasValue && (range[1] == simulationChartData.length)) {
      return (
        <polygon
          key={props.key}
          points="0,-7 1.6,-2.2 6.7,-2.2 2.5,0.8 4.1,5.8 0,2.8 -4.1,5.8 -2.5,0.8 -6.7,-2.2 -1.6,-2.2"
          transform={`translate(${props.cx}, ${props.cy})`}
          fill="#facc15"
          stroke="#facc15"
          strokeWidth={1}
        />
      );
    }

    return (
      <circle
        key={props.key}
        cx={props.cx}
        cy={props.cy}
        r={2}
        fill="white"
        stroke={props.stroke}
        strokeWidth={2}
        opacity={props.payload?.hasUsedChargedMove && hasValue ? 1 : 0}
      />
    );
  };

  
  function RewindSimulation(): void {
    if (previousSteps.length === 0) return;
    setGameStatus(previousSteps[previousSteps.length - 1]);
    setPreviousSteps((prev) => prev.slice(0, prev.length - 1));
  }

  function changeChargedMoveChance(value: number): void {
    if (!gameStatus) return;

    let previousStepsCopy: RaidStatus[] = [];
    previousSteps.forEach((step) => {
      if (step) {
        const clonedStep = cloneRaidStatus(step);
        if (clonedStep) {
          clonedStep.chargedMoveChance = value;
          previousStepsCopy.push(clonedStep);
        }
      }
    });
    setPreviousSteps(previousStepsCopy);
    const currentGameStatus = cloneRaidStatus(gameStatus)!;
    currentGameStatus.chargedMoveChance = value;
    setGameStatus({ ...currentGameStatus });
  }

  return (
    <>
      <Button onClick={startSimulation} className="w-full py-2 text-white bg-primary rounded-lg">
        Play
      </Button>
      <p className="text-sm italic text-muted-foreground mt-2">
        <Switch onCheckedChange={(checked) => handleSwitch(checked, setEnergyResolveBug)} checked={energyResolveBug}/> Energy Resolve Bug
      </p>
      <p className="text-sm italic text-muted-foreground my-2">Set custom relobby time ({relobbyTime} seconds):</p>
        <Slider onValueChange={(value) => handleRelobbyTime(value[0])} value={[relobbyTime]} max={10} step={1} min={1} className="w-[60%] mb-1" color="bg-blue-700"/>
       {customChargedMoveChance && startedSim && (
        <>
          <p className="text-sm italic text-muted-foreground my-2">Charged Move Chance: {(gameStatus!.chargedMoveChance * 100).toFixed(0)}% (Default of 30%)</p>
          <Slider onValueChange={(value) => changeChargedMoveChance(value[0])} value={[gameStatus?.chargedMoveChance ?? 0]} max={1} step={0.05} min={0} className="w-[60%] mb-1" color="bg-blue-700"/>
          </>
        )}
        
      <div className="w-full">
      {startedSim &&
      <ClickSparkWithProps
        sparkColor={darkMode ? "#fff" : "#000"}
        shape="dot"
        sparkCount={1000}
        sparkSize={18}
        sparkRadius={40}
        duration={500}
        randomness={0}
        disabled={showSparks ? false : true}>
        <div>
          <Card className="mt-4 py-4 px-4 mb-2 dark:bg-neutral-900">
          <div className="flex flex-col space-y-1">
            <div className="flex flex-row justify-between items-center">
              <label className="font-bold text-xs">Raid ({gameStatus ? (PoGoAPI.getRaidTime(raidMode) - gameStatus.timer > 0 ? PoGoAPI.getRaidTime(raidMode) - gameStatus.timer : 0) : 0}s)</label>
              <button onClick={RewindSimulation} className="py-1 px-2 text-white text-xs bg-primary rounded-lg">Rewind ({previousSteps.length ?? 0})</button>
            </div>
            <Separator className=""/>
            <p className={"text-xs " + (gameStatus?.enrageCurrentMessage?.message.startsWith("Timeout reached") ? "text-red-600" : "")}>{gameStatus?.enrageCurrentMessage?.message}</p>
            <Separator className=""/>
            <label className={"font-bold text-sm"}>{(gameStatus!.enemyPokemonMaxHealth - gameStatus!.enemyPokemonDamage) < 0 ? "The Raid Boss has been defeated!" : (gameStatus?.globalCurrentMessage?.message)}</label>
          
            <div className="flex flex-row justify-between items-end ">
              <label className="text-xs pt-2">Boss: {PoGoAPI.getPokemonNamePB(defender.pokemonId, allEnglishText)}</label>
              <label className="text-xs pt-2">{showHP ? `HP: ${gameStatus!.enemyPokemonMaxHealth - gameStatus!.enemyPokemonDamage}/${gameStatus?.enemyPokemonMaxHealth}` : ""}</label>
            </div>
            {gameStatus && <Progress color={getHealthBarColor(((gameStatus.enemyPokemonMaxHealth - gameStatus.enemyPokemonDamage) / gameStatus.enemyPokemonMaxHealth) * 100)} value={((gameStatus.enemyPokemonMaxHealth - gameStatus.enemyPokemonDamage) / gameStatus.enemyPokemonMaxHealth) * 100} className="w-full"/>}
            
            <div className="flex flex-row justify-between">
              <p className="text-xs min-h-8">{gameStatus?.enemyCurrentMessage?.message}</p>
            </div>

            <Separator className="my-2"/>

            <div className="flex flex-row justify-between items-end">
              <label className="text-xs pt-2">Active: {PoGoAPI.getPokemonNamePB(attacker[gameStatus!.activeAllyIndex].pokemonId, allEnglishText)}</label>
              <label className="text-xs pt-2">{showHP ? `HP: ${gameStatus!.allyPokemonMaxHealth[gameStatus!.activeAllyIndex] - gameStatus!.allyPokemonDamage[gameStatus!.activeAllyIndex]}/${gameStatus?.allyPokemonMaxHealth[gameStatus!.activeAllyIndex]}` : ""}</label>
            </div>
            {gameStatus && <Progress color={getHealthBarColor(((gameStatus.allyPokemonMaxHealth[gameStatus.activeAllyIndex] - gameStatus.allyPokemonDamage[gameStatus.activeAllyIndex]) / gameStatus.allyPokemonMaxHealth[gameStatus.activeAllyIndex]) * 100)} value={((gameStatus.allyPokemonMaxHealth[gameStatus.activeAllyIndex] - gameStatus.allyPokemonDamage[gameStatus.activeAllyIndex]) / gameStatus.allyPokemonMaxHealth[gameStatus.activeAllyIndex]) * 100} className="w-full"/>}
            <div className="w-[100%]">
                <label className="text-xs items-end">Energy: {gameStatus?.allyEnergy[gameStatus!.activeAllyIndex]}/100</label>
                <div className="flex flex-row justify-between space-x-2">
                  <Progress separators={Math.floor(100/(-chargedMove[gameStatus!.activeAllyIndex]?.energyDelta))} color={"type-" + PoGoAPI.formatTypeName(chargedMove[gameStatus!.activeAllyIndex]?.type).toLowerCase()} value={(gameStatus!.allyEnergy[gameStatus!.activeAllyIndex] / 100) * 100} className="w-full"/>
                  {secondChargedMove[gameStatus!.activeAllyIndex] && (
                    <Progress separators={Math.floor(100/(-secondChargedMove[gameStatus!.activeAllyIndex]?.energyDelta))} color={"type-" + PoGoAPI.formatTypeName(secondChargedMove[gameStatus!.activeAllyIndex]?.type).toLowerCase()} value={(gameStatus!.allyEnergy[gameStatus!.activeAllyIndex] / 100) * 100} className="w-full"/>
                  )}
                </div>
              </div>
            <div className="flex flex-row justify-between items-end space-x-4">
              <div className="w-[50%] flex flex-col items-end">
                <label className={"text-xs items-end"}>{showDPS ? ((gameStatus!.enemyPokemonDamage ? gameStatus!.enemyPokemonDamage : 0)/ (gameStatus!.timer || 1)).toFixed(2) + " DPS" : ""} </label>
              </div>
            </div>

            <div className="flex flex-row justify-between">
              <p className="text-xs min-h-8">{gameStatus?.allyCurrentMessage?.message}</p>
            </div>
            
            
            {(gameStatus!.enemyPokemonMaxHealth - gameStatus!.enemyPokemonDamage > 0) && !(gameStatus!.timeout) &&
              <>
              {gameStatus?.allyCooldown === 0 && gameStatus?.isRelobby === 0 &&
              <>
                <Separator className="my-4"/>
                <Button onClick={() => SendMessage("fast")} className={"w-full py-2 text-white bg-primary rounded-lg type-" + PoGoAPI.formatTypeName(quickMove[gameStatus!.activeAllyIndex]?.type).toLowerCase()}>{PoGoAPI.formatMoveName(quickMove[gameStatus!.activeAllyIndex]?.moveId)}</Button>
                {gameStatus?.chargedMoveCooldown === 0 ? (
                  <Button onClick={() => SendMessage("charged")} className={"w-full py-2 text-white bg-primary rounded-lg type-" + PoGoAPI.formatTypeName(chargedMove[gameStatus!.activeAllyIndex]?.type).toLowerCase()}>{PoGoAPI.formatMoveName(chargedMove[gameStatus!.activeAllyIndex]?.moveId)}</Button>
                ) : <Button onClick={() => {}} className={"w-full py-2 text-white bg-primary rounded-lg type-" + PoGoAPI.formatTypeName(chargedMove[gameStatus!.activeAllyIndex]?.type).toLowerCase()}>On Cooldown!</Button>}
                {secondChargedMove[gameStatus!.activeAllyIndex] && (
                  gameStatus?.chargedMoveCooldown === 0 ? (
                  <Button onClick={() => SendMessage("charged2")} className={"w-full py-2 text-white bg-primary rounded-lg type-" + PoGoAPI.formatTypeName(secondChargedMove[gameStatus!.activeAllyIndex]?.type).toLowerCase()}>{PoGoAPI.formatMoveName(secondChargedMove[gameStatus!.activeAllyIndex]?.moveId)}</Button>
                ) : <Button onClick={() => {}} className={"w-full py-2 text-white bg-primary rounded-lg type-" + PoGoAPI.formatTypeName(secondChargedMove[gameStatus!.activeAllyIndex]?.type).toLowerCase()}>On Cooldown!</Button>
                )}
                <Separator className="my-4"/>
                <div className="flex flex-row justify-center items-center space-x-2">
                  <Button onClick={() => SendMessage("dodge")} className="w-full py-2 text-white bg-primary rounded-lg">{"Dodge"}</Button>
                </div>
              </>}
              {gameStatus?.allyCooldown === 0 && gameStatus?.isRelobby === 0 &&
              <>
              
                <Separator className="my-4"/>
                {(gameStatus!.allyPokemonDamage[0] < gameStatus!.allyPokemonMaxHealth[0]) && (gameStatus!.activeAllyIndex !== 0) ? 
                  <>
                    <Button onClick={() => SendMessage("switch0")} className="w-full text-white rounded-lg flex-col">
                      <label className="text-center">Switch to {PoGoAPI.getPokemonNamePB(attacker[0].pokemonId, allEnglishText)}</label>
                      <div className="w-full relative">
                        <Progress color={getHealthBarColor(((gameStatus.allyPokemonMaxHealth[0] - gameStatus.allyPokemonDamage[0]) / gameStatus.allyPokemonMaxHealth[0]) * 100)} value={((gameStatus.allyPokemonMaxHealth[0] - gameStatus.allyPokemonDamage[0]) / gameStatus.allyPokemonMaxHealth[0]) * 100} className="self-end absolute"/>
                      </div>
                    </Button>
                  </> : null}
                {attacker.length >= 2 && (gameStatus!.allyPokemonDamage[1] < gameStatus!.allyPokemonMaxHealth[getIndexOrMax(1, attacker)]) && (gameStatus!.activeAllyIndex !== 1) ? 
                  <>
                    <Button onClick={() => SendMessage("switch1")} className="w-full text-white bg-primary rounded-lg flex-col">
                      <label className="text-center">Switch to {PoGoAPI.getPokemonNamePB(attacker[getIndexOrMax(1, attacker)].pokemonId, allEnglishText)}</label>
                      <div className="w-full relative">
                        <Progress color={getHealthBarColor(((gameStatus.allyPokemonMaxHealth[getIndexOrMax(1, attacker)] - gameStatus.allyPokemonDamage[getIndexOrMax(1, attacker)]) / gameStatus.allyPokemonMaxHealth[getIndexOrMax(1, attacker)]) * 100)} value={((gameStatus.allyPokemonMaxHealth[getIndexOrMax(1, attacker)] - gameStatus.allyPokemonDamage[getIndexOrMax(1, attacker)]) / gameStatus.allyPokemonMaxHealth[getIndexOrMax(1, attacker)]) * 100} className="self-end absolute"/>
                      </div>
                    </Button>
                  </> : null}
                {attacker.length >= 3 && (gameStatus!.allyPokemonDamage[2] < gameStatus!.allyPokemonMaxHealth[getIndexOrMax(2, attacker)]) && (gameStatus!.activeAllyIndex !== 2) ? 
                  <>
                    <Button onClick={() => SendMessage("switch2")} className="w-full text-white bg-primary rounded-lg flex-col ">
                      <label className=" text-center">Switch to {PoGoAPI.getPokemonNamePB(attacker[getIndexOrMax(2, attacker)].pokemonId, allEnglishText)}</label>
                      <div className="w-full relative">
                        <Progress color={getHealthBarColor(((gameStatus.allyPokemonMaxHealth[getIndexOrMax(2, attacker)] - gameStatus.allyPokemonDamage[getIndexOrMax(2, attacker)]) / gameStatus.allyPokemonMaxHealth[getIndexOrMax(2, attacker)]) * 100)} value={((gameStatus.allyPokemonMaxHealth[getIndexOrMax(2, attacker)] - gameStatus.allyPokemonDamage[getIndexOrMax(2, attacker)]) / gameStatus.allyPokemonMaxHealth[getIndexOrMax(2, attacker)]) * 100} className="self-end absolute"/>
                      </div>
                    </Button>
                  </> : null}
                  {attacker.length >= 4 && (gameStatus!.allyPokemonDamage[3] < gameStatus!.allyPokemonMaxHealth[getIndexOrMax(3, attacker)]) && (gameStatus!.activeAllyIndex !== 3) ?
                  <>
                    <Button onClick={() => SendMessage("switch3")} className="w-full text-white rounded-lg flex-col">
                      <label className="text-center">Switch to {PoGoAPI.getPokemonNamePB(attacker[getIndexOrMax(3, attacker)].pokemonId, allEnglishText)}</label>
                      <div className="w-full relative">
                        <Progress color={getHealthBarColor(((gameStatus.allyPokemonMaxHealth[getIndexOrMax(3, attacker)] - gameStatus.allyPokemonDamage[getIndexOrMax(3, attacker)]) / gameStatus.allyPokemonMaxHealth[getIndexOrMax(3, attacker)]) * 100)} value={((gameStatus.allyPokemonMaxHealth[getIndexOrMax(3, attacker)] - gameStatus.allyPokemonDamage[getIndexOrMax(3, attacker)]) / gameStatus.allyPokemonMaxHealth[getIndexOrMax(3, attacker)]) * 100} className="self-end absolute"/>
                      </div>
                    </Button>
                  </> : null}
                  {attacker.length >= 5 && (gameStatus!.allyPokemonDamage[4] < gameStatus!.allyPokemonMaxHealth[getIndexOrMax(4, attacker)]) && (gameStatus!.activeAllyIndex !== 4) ?
                  <>
                    <Button onClick={() => SendMessage("switch4")} className="w-full text-white rounded-lg flex-col">
                      <label className="text-center">Switch to {PoGoAPI.getPokemonNamePB(attacker[getIndexOrMax(4, attacker)].pokemonId, allEnglishText)}</label>
                      <div className="w-full relative">
                        <Progress color={getHealthBarColor(((gameStatus.allyPokemonMaxHealth[getIndexOrMax(4, attacker)] - gameStatus.allyPokemonDamage[getIndexOrMax(4, attacker)]) / gameStatus.allyPokemonMaxHealth[getIndexOrMax(4, attacker)]) * 100)} value={((gameStatus.allyPokemonMaxHealth[getIndexOrMax(4, attacker)] - gameStatus.allyPokemonDamage[getIndexOrMax(4, attacker)]) / gameStatus.allyPokemonMaxHealth[getIndexOrMax(4, attacker)]) * 100} className="self-end absolute"/>
                      </div>
                    </Button>
                  </> : null}
                  {attacker.length >= 6 && (gameStatus!.allyPokemonDamage[5] < gameStatus!.allyPokemonMaxHealth[getIndexOrMax(5, attacker)]) && (gameStatus!.activeAllyIndex !== 5) ?
                  <>
                    <Button onClick={() => SendMessage("switch5")} className="w-full text-white rounded-lg flex-col">
                      <label className="text-center">Switch to {PoGoAPI.getPokemonNamePB(attacker[getIndexOrMax(5, attacker)].pokemonId, allEnglishText)}</label>
                      <div className="w-full relative">
                        <Progress color={getHealthBarColor(((gameStatus.allyPokemonMaxHealth[getIndexOrMax(5, attacker)] - gameStatus.allyPokemonDamage[getIndexOrMax(5, attacker)]) / gameStatus.allyPokemonMaxHealth[getIndexOrMax(5, attacker)]) * 100)} value={((gameStatus.allyPokemonMaxHealth[getIndexOrMax(5, attacker)] - gameStatus.allyPokemonDamage[getIndexOrMax(5, attacker)]) / gameStatus.allyPokemonMaxHealth[getIndexOrMax(5, attacker)]) * 100} className="self-end absolute"/>
                      </div>
                    </Button>
                  </> : null}
                  
                  
              </>}
                {gameStatus?.isRelobby !== 2 && (<>
                  <Separator className="my-4"/>
                  <Button onClick={() => SendMessage("next")} className="w-full py-2 text-white bg-primary rounded-lg">Next Turn</Button>
                </>)}
                {gameStatus?.isRelobby !== 1 && (
                  <>
                  <Separator className="my-4"/>
                    {relobbyConfirmation ? (
                      <div className="flex flex-col gap-2">
                        <div className="flex gap-2">
                          <Button onClick={() => {SendMessage("relobby"); }} className="w-full py-2 text-white bg-green-500 rounded-lg">Yes</Button>
                          <Button onClick={() => setRelobbyConfirmation(false)} className="w-full py-2 text-white bg-primary rounded-lg">No</Button>
                        </div>
                        <p className="text-sm text-muted-foreground text-center">
                          Are you sure you want to relobby?
                        </p>
                      </div>
                    ) : (
                      <Button onClick={() => setRelobbyConfirmation(true)} className="w-full py-2 text-white bg-primary rounded-lg">
                        Relobby
                      </Button>
                    )}
                  </>
                )}
              </>
            }
          </div>
        </Card>
        <div className="flex flex-row justify-between items-center space-x-2">
            <Button
          onClick={() => {setShowCard(!showCard); setShowSummary(false);}} className="w-full py-2 text-white bg-primary rounded-lg mt-2"
        >
          {showCard ? "Hide" : "Show"} Graphic
        </Button>
        <Button
          onClick={() => {setShowSummary(!showSummary); setShowCard(false);}} className="w-full py-2 text-white bg-primary rounded-lg mt-2"
        >
          {showSummary ? "Hide" : "Show"} Summary
        </Button>
        </div>
        {showCard && (<Card className="mt-4 py-4 px-4 mb-2">
            <CardTitle className="text-sm">Simulation Graphic</CardTitle>
            <CardDescription className="text-xs">The log of the simulation will be displayed here.</CardDescription>
          <ChartContainer config={simulationChartConfig} className="min-h-[240px] w-full">
            <LineChart data={chartData} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="turn" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis tickLine={false} axisLine={false} tickMargin={8} width={42} />
              {gameStatus!.timer > 0 && Number.isFinite(requiredDPS) && (<ReferenceLine
                y={requiredDPS}
                stroke="#e08e8e"
                strokeDasharray="6 4"
                ifOverflow="extendDomain"
                label={{
                  value: `Required DPS: ${requiredDPS.toFixed(2)}`,
                  position: "insideTopRight",
                  fill: "#e08e8e",
                  fontSize: 12,
                }}
              />)}
              <ChartTooltip 
                content={
                  <ChartTooltipContent
                    className="dark:bg-gray-800"
                    labelFormatter={(label, payload) => {
                      const point = payload?.[0]?.payload as typeof slicedSimulationChartData[number] | undefined;
                      return (
                        <div className="grid gap-1">
                          <span>Turn {label}</span>
                          {point?.isRelobbying ? <span className="font-normal text-red-600">Relobbying...</span> : <>
                            <span className="font-normal">Time: {point?.turn}s</span>
                            <span className="font-normal">Active: {point?.activeAllyName ?? "Unknown Pokemon"}</span>
                            <span className="font-normal">Ally HP: {point?.allyHP ?? "Unknown"}</span>
                            <span className="font-normal">Ally Energy: {point?.allyEnergy ?? "Unknown"}</span>
                            <span className="font-normal">Enemy HP: {point?.enemyHP ?? "Unknown"}</span>
                            
                          </>}
                        </div>
                      );
                    }}
                    formatter={(value) => (
                      <span>Current DPS: {Number(value).toFixed(2)}</span>
                    )}
                  />
                }
              />
              <Line type="monotone" dataKey="currentDPS1" stroke="var(--color-currentDPS1)" strokeWidth={2} dot={renderChargedMoveDot} strokeLinejoin="round" connectNulls={false} />
              <Line type="monotone" dataKey="currentDPS2" stroke="var(--color-currentDPS2)" strokeWidth={2} dot={renderChargedMoveDot} strokeLinejoin="round" connectNulls={false} />
              <Line type="monotone" dataKey="currentDPS3" stroke="var(--color-currentDPS3)" strokeWidth={2} dot={renderChargedMoveDot} strokeLinejoin="round" connectNulls={false} />
              <Line type="monotone" dataKey="currentDPS4" stroke="var(--color-currentDPS4)" strokeWidth={2} dot={renderChargedMoveDot} strokeLinejoin="round" connectNulls={false} />
              <Line type="monotone" dataKey="currentDPS5" stroke="var(--color-currentDPS5)" strokeWidth={2} dot={renderChargedMoveDot} strokeLinejoin="round" connectNulls={false} />
              <Line type="monotone" dataKey="currentDPS6" stroke="var(--color-currentDPS6)" strokeWidth={2} dot={renderChargedMoveDot} strokeLinejoin="round" connectNulls={false} />
            </LineChart>
          </ChartContainer>
          <div className="flex flex-row justify-between items-center mt-2">
            <Slider
              defaultValue={range}
              max={simulationChartData.length}
              step={1}
              min={0}
              className="w-full mb-1"
              color="bg-blue-700"
              onValueChange={(value) => setRange([value[0], value[1]])}
            />
          </div>
          <div className="flex flex-col space-y-1 my-4 ">
            {attacker.slice(0, attacker.length).map((pokemon: any, index: number) => (
              <div key={index} className="flex flex-row items-center space-x-2">
                <Badge
                  className="font-bold text-white"
                  style={{ backgroundColor: simulationChartColors[index] }}
                >
                  {index + 1}.
                </Badge>{" "}
                <div>
                  <p className="text-sm font-medium">{PoGoAPI.getPokemonNamePB(pokemon?.pokemonId, allEnglishText)} <span className="text-xs text-muted-foreground">(Lv. {attackerStats[index][0]} - {attackerStats[index][1]}/{attackerStats[index][2]}/{attackerStats[index][3]})</span></p>
                  <p className="text-xs text-muted-foreground">{PoGoAPI.formatMoveName(quickMove[index]?.moveId)} | {PoGoAPI.formatMoveName(chargedMove[index]?.moveId)} {secondChargedMove[index] && `| ${PoGoAPI.formatMoveName(secondChargedMove[index].moveId)}`}</p>
                  <p className="text-xs text-muted-foreground">DPS: {(gameStatus?.allyTDO[index] ? gameStatus?.allyTDO[index] / (gameStatus?.allyActiveTurns[index] ? gameStatus?.allyActiveTurns[index] : 1) : 0).toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Vs. {PoGoAPI.getPokemonNamePB(defender.pokemonId, allEnglishText)} in a {PoGoAPI.raidSurname(raidMode)} raid with {weather} weather and {advenEffect} adventure effect.
          </p>
        </Card>)}
        {showSummary && (
          <Card className="mt-4 py-4 px-4 mb-2">
          <CardTitle className="text-sm">Simulation Summary</CardTitle>
          <CardDescription className="text-xs">The summary of the simulation will be displayed here.</CardDescription>
          <div className="flex flex-col space-y-1 mt-2">
            {PoGoAPI.GetSimulationSummary(gameStatus!).map((entry, index) => {
              const moveTokens = entry.moveSequence.match(/c2|./g) ?? [];
              const fastMoveCount = moveTokens.filter((move) => move === "f").length;
              const chargedMoveCount = moveTokens.filter((move) => move === "c").length;
              const secondChargedMoveCount = moveTokens.filter((move) => move === "c2").length;
              const secondChargedMoveData = secondChargedMove[entry.activeIndex];

              return (
              <div key={index} className="flex flex-col items-start space-x-2 space-y-1">
                <div className="flex flex-row items-center space-x-2">
                  <Badge
                    className="font-bold text-white"
                    style={{ backgroundColor: simulationChartColors[entry.activeIndex] }}
                  >
                    {entry.activeIndex + 1}.
                  </Badge>{" "}
                  <p className="text-sm font-medium">{PoGoAPI.getPokemonNamePB(attacker[entry.activeIndex]?.pokemonId, allEnglishText)}</p>
                  <p className="text-xs text-muted-foreground">({entry.startingTurn !== null ? entry.startingTurn/2+"s" : "N/A"} - {entry.endingTurn !== null ? entry.endingTurn/2+"s" : "N/A"})</p>
                </div>
                <p className="text-xs text-muted-foreground">
                  f: {PoGoAPI.formatMoveName(quickMove[entry.activeIndex]?.moveId)} | c: {PoGoAPI.formatMoveName(chargedMove[entry.activeIndex]?.moveId)}
                  {secondChargedMoveData && ` | c2: ${PoGoAPI.formatMoveName(secondChargedMoveData.moveId)}`}
                </p>
                <p className="text-xs text-muted-foreground">
                  f: {fastMoveCount} | c: {chargedMoveCount}
                  {secondChargedMoveData && ` | c2: ${secondChargedMoveCount}`}
                </p>
                <div className="flex flex-wrap items-center ">
                  {moveTokens.map((move, moveIndex) => (
                    <Fragment key={moveIndex}>
                      {move === "r" ? (
                        <div className="basis-full flex items-center gap-2 my-1">
                          <Separator className="flex-1" />
                          <span className="text-xs text-muted-foreground">relobby...</span>
                          <Separator className="flex-1" />
                        </div>
                      ) : (
                        <>
                          <Badge className={"m-1 text-xxs w-6 h-6 flex items-center justify-center text-white type-"+(move === "f" ? (quickMove[entry.activeIndex]?.type)?.replace("POKEMON_TYPE_", "").toLowerCase() : move === "c" ? (chargedMove[entry.activeIndex]?.type)?.replace("POKEMON_TYPE_", "").toLowerCase() : move === "c2" ? (secondChargedMoveData?.type)?.replace("POKEMON_TYPE_", "").toLowerCase() : "gray")}>{move}</Badge>
                          {(move === "c" || move === "c2") && <span className="basis-full h-0" />}
                        </>
                      )}
                    </Fragment>
                  ))}
                </div>
                
                
                <Separator className="my-1"/>
              </div>
            );
            })}
            
            <CardTitle className="text-sm mt-4">Total moves for each Pokémon</CardTitle>
            {attacker.slice(0, attacker.length).map((pokemon: any, index: number) => {
              const summaryEntries = PoGoAPI.GetSimulationSummary(gameStatus!).filter(entry => entry.activeIndex === index);
              const moveCounts = summaryEntries.reduce((counts, entry) => {
                for (const move of entry.moveSequence.match(/c2|./g) ?? []) {
                  if (move === "f") counts.fast++;
                  if (move === "c") counts.charged++;
                  if (move === "c2") counts.secondCharged++;
                }
                return counts;
              }, { fast: 0, charged: 0, secondCharged: 0 });
              const secondChargedMoveData = secondChargedMove[index];
              const totalDamage = gameStatus!.allyTDO[index];
              return (
                <div key={index} className="flex flex-col items-start space-x-2">
                  <p className="text-xs  font-bold">
                    {index+1}º - {PoGoAPI.getPokemonNamePB(pokemon?.pokemonId, allEnglishText)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {PoGoAPI.formatMoveName(quickMove[index]?.moveId)}: {moveCounts.fast} | {PoGoAPI.formatMoveName(chargedMove[index]?.moveId)}: {moveCounts.charged}
                    {secondChargedMoveData && ` | ${PoGoAPI.formatMoveName(secondChargedMoveData.moveId)}: ${moveCounts.secondCharged}`}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Damage done: {totalDamage} ({(totalDamage / gameStatus!.enemyPokemonDamage * 100).toFixed(2)}%)
                  </p>
                </div>
              );
            })}
                
          </div>
        </Card>
        )}
        </div>
        </ClickSparkWithProps>
        }
        
    </div>
    </>);
}
