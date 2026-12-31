"use client";

import { useState, useEffect, useRef } from "react";
import { PoGoAPI } from "../../lib/PoGoAPI";
import { Button } from "./ui/button";
import { Badge } from "@/components/ui/badge"
import { CardHeader, Card, CardTitle, CardContent, CardDescription } from "./ui/card";
import { Switch } from "./ui/switch";
import { Progress } from "./ui/progress";
import { Slider } from "./ui/slider";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { RAID_TIERS, fullHp, ownSoloSummary, serverSoloSummary, settingNotes, simulateRaid, soloRaidFromPage, stoppedEarlyNotes, tankNotes, type RaidAnswer, type SoloSummary, type TankStay } from "../../lib/pokebattler";
import { usePieceView, useServerQuestion } from "./use-engine";
import { ServerStatus } from "./engine";
import { SoloComparison } from "./solo-comparison";
import { WatchBattle } from "./watch-battle";

export default function CalculateButtonMultiSimulateAdvanced({
  attacker,
  defender,
  quickMove,
  chargedMove,
  secondChargedMove,
  quickMoveDefender,
  chargedMoveDefender,
  attackerStats,
  defenderStats,
  raidMode,
  bonusAttacker,
  bonusDefender,
  allEnglishText,
  boost = "none",
  allTypes,
}: {
  attacker: any;
  defender: any;
  quickMove: any;
  chargedMove: any;
  secondChargedMove: any;
  quickMoveDefender: any;
  chargedMoveDefender: any;
  attackerStats: any;
  defenderStats: any;
  raidMode: string;
  bonusAttacker: any;
  bonusDefender: any;
  allEnglishText: any;
  boost: string;
  allTypes: any;
}) {

  const TOTAL_SIM_AMOUNT = 2000;
  
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const [time, setTime] = useState<number>(0);
  const [qau, setQau] = useState<any | null>({ attackerQuickAttackUses: 0, defenderQuickAttackUses: 0 });
  const [cau, setCau] = useState<any | null>({ attackerChargedAttackUses: 0, defenderChargedAttackUses: 0 });
  const [graphic, setGraphic] = useState<any | null>(null);
  const [faints, setFaints] = useState<any | null>(null);
  const [teamCount, setTeamCount] = useState<number>(parseInt(searchParams.get("pokemon_team_number") ?? "6"));
  const [relobbyTime, setRelobbyTime] = useState<number>(parseInt(searchParams.get("relobby_time") ?? "8"));
  const [avoidCharged, setAvoidCharged] = useState<boolean>(searchParams.get("can_dodge") === "true");
  const [attackerDamage, setAttackerDamage] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [visibleEntries, setVisibleEntries] = useState(50);
  const [peopleCount, setPeopleCount] = useState<number>(parseInt(searchParams.get("teams_number") ?? "1"));
  const [partyPower, setPartyPower] = useState<boolean>(searchParams.get("party_power") === "true");
  const [energyResolveBug, setEnergyResolveBug] = useState<boolean>(searchParams.get("energy_resolve_bug") === "true");
  
  const [roles, setRoles] = useState<string[]>(Array(attacker.length).fill("dps")); // Default role is "dps" for all attackers

  const [stay, setStay] = useState<TankStay>("worth"); // How long a Catch Tank stays in the server's battle

  const [simHasWon, setSimHasWon] = useState<number>(0);

  const [simAmount, setSimAmount] = useState<number>(0);
  const [winAmount, setWinAmount] = useState<number>(0);

  const [allyStats, setAllyStats] = useState<{ tdo: number[]; turns: number[] }>({ tdo: Array(6).fill(0), turns: Array(6).fill(0) });
  const [bestDPS, setBestDPS] = useState<number[]>(Array(6).fill(0));
  const [worstDPS, setWorstDPS] = useState<number[]>(Array(6).fill(9999999999));

  const [bestLog, setBestLog] = useState<any | null>(null);

  const [showLog, setShowLog] = useState<boolean>(false);

  const runIdRef = useRef(0);

  const view = usePieceView("raidSeveralTeams");
  const { question, run, reset } = useServerQuestion<RaidAnswer>("raid-many");
  const answer = question.status === "done" ? question.answer : null;

  const [own, setOwn] = useState<SoloSummary | null>(null);

  // This simulator plays one trainer alone, whatever the number of teams above is.
  const askServer = () => run(async (options) =>
    simulateRaid(soloRaidFromPage({ attacker, defender, quickMove, chargedMove, secondChargedMove, quickMoveDefender, chargedMoveDefender, attackerStats, defenderStats, raidMode, bonusAttacker, boost, relobbyTime }, roles, stay), options));

  useEffect(() => cancelSimulation(), [view, roles, stay]);

  const [dataShow, setDataShow] = useState<string|null>(null);
  
  const colors = ["from-red-500", "from-blue-500", "from-green-500", "from-yellow-500", "from-purple-500", "from-pink-500"];
  
  const basiccolors = ["bg-red-500", "bg-blue-500", "bg-green-500", "bg-yellow-500", "bg-purple-500", "bg-pink-500"];

  const opaqueColors = ["bg-red-500/20", "bg-blue-500/20", "bg-green-500/20", "bg-yellow-500/20", "bg-purple-500/20", "bg-pink-500/20"];

  const slotColor = (index: number) => {
    return colors[index];
  }

  useEffect(() => {
    const loadParams = () => {
      const dodge = searchParams.get("can_dodge");
      const pokemon_team_number = searchParams.get("pokemon_team_number");
      const relobby_time = searchParams.get("relobby_time");
      const teams_number = searchParams.get("teams_number");
      const party_power = searchParams.get("party_power");
      const energy_resolve_bug = searchParams.get("energy_resolve_bug");

      if (dodge) {
        setAvoidCharged(dodge === "true");
      }
      if (pokemon_team_number) {
        setTeamCount(parseInt(pokemon_team_number));
      }
      if (relobby_time) {
        setRelobbyTime(parseInt(relobby_time));
      }
      if (teams_number) {
        setPeopleCount(parseInt(teams_number));
      }
      if (party_power) {
        setPartyPower(party_power === "true");
      }
      if (energy_resolve_bug) {
        setEnergyResolveBug(energy_resolve_bug === "true");
      }
    }

    loadParams();
  }, []);

  useEffect(() => {
    setTime(0);
    setQau(0);
    setCau(0);
    setGraphic(null);
    cancelSimulation();

  }, [attacker, defender, quickMove, chargedMove, bonusAttacker, bonusDefender, attackerStats, defenderStats, raidMode, quickMoveDefender, chargedMoveDefender, boost]);

const typeColors: { [key: string]: string } = {
          normal: "text-normal",
          fighting: "text-fighting",
          flying: "text-flying",
          poison: "text-poison",
          ground: "text-ground",
          rock: "text-rock",
          bug: "text-bug",
          ghost: "text-ghost",
          steel: "text-steel",
          fire: "text-fire",
          water: "text-water",
          grass: "text-grass",
          electric: "text-electric",
          psychic: "text-psychic",
          ice: "text-ice",
          dragon: "text-dragon",
          dark: "text-dark",
          fairy: "text-fairy",
        };

      const textTypeColor = (type: string) => {
        return typeColors[type] || "text-gray-500"; // Default to gray if type not found
      }

      const hpColor = (hpPercentage: number) => {
        if (hpPercentage > 0.5) {
          return "bg-green-500";
        } else if (hpPercentage > 0.2) {
          return "bg-yellow-500";
        } else {
          return "bg-red-500";
        }
      }
      
      const enemyHpColor = (hpPercentage: number) => {
        if (hpPercentage > 0.5) {
          return "bg-green-500";
        } else if (hpPercentage > 0.25) {
          return "bg-yellow-500";
        } else {
          return "bg-red-500";
        }
      }

  const calculateDamage = async (useServer = view === "pokebattler") => {
    if (!attacker || !defender || !quickMove || !chargedMove || !quickMoveDefender || !chargedMoveDefender) return;
    for (let i = 0; i < attacker.length; i++) {
      if (attacker[i]) {
        if (!attackerStats[i]) {
          return;
        }
        if (!quickMove[i]) {
          return;
        }
        if (!chargedMove[i]) {
          return;
        }
      } else {
        return;
      }
    }

    if (useServer) {
      cancelSimulation();
      await askServer();
      return;
    }
    // PokéChespin's result comes first; the server is asked at the same time and stands beside it.
    if (view === "beside" && raidMode !== "normal") void askServer();
    else if (!answer) reset();

    const yieldToBrowser = () => new Promise<void>(resolve => setTimeout(resolve, 0));

    // increment run id to identify this run; cancel by incrementing again
    runIdRef.current += 1;
    const currentRunId = runIdRef.current;

    setLoading(true);
    setBestLog(null);
    setOwn(null);
    setSimAmount(0);
    setWinAmount(0);
    setSimHasWon(0);
    // Both should have the same weather boost.
    const defenderBonusesMod = [bonusAttacker[0][0], bonusDefender[1], raidMode === "normal" ? bonusDefender[2] : false, raidMode === "normal" ? bonusDefender[3] : 0];
    let completedSimulations = 0;
    const ownStart = performance.now();
    const battles: { success: boolean; totalTDO: number[]; seconds: number }[] = [];
    let completedWins = 0;

    let avgTDO = Array(attacker.length).fill(0);
    let avgTurns = Array(attacker.length).fill(0);
    let bestTurnCount = Number.MAX_SAFE_INTEGER;
    
    for (let i = 0; i < TOTAL_SIM_AMOUNT; i++) {
      // check for cancellation
      if (runIdRef.current !== currentRunId) {
        //console.log(`Simulation run ${currentRunId} cancelled at iteration ${i}`);
        break;
      }

      const { success, totalTDO, turns, log } = await PoGoAPI.RaidSimulatorSTATUS(attacker, defender, quickMove, chargedMove, secondChargedMove, quickMoveDefender, chargedMoveDefender, attackerStats, defenderStats, raidMode, bonusAttacker, defenderBonusesMod, teamCount, allTypes, false, relobbyTime, raidMode.endsWith("shadow"), peopleCount, partyPower, boost, false, null ,roles);
      completedSimulations += 1;
      battles.push({ success, totalTDO: [...totalTDO], seconds: log[log.length - 1]?.turn ?? 0 });
      if (success) {
        completedWins += 1;
        if (log.length < bestTurnCount) {
          bestTurnCount = log.length;
          setBestLog(log);
        }
      }
      for (let j = 0; j < totalTDO.length; j++) {
        let dps = totalTDO[j] / turns[j];
        // update bestDPS using functional updater to avoid stale closures
        setBestDPS(prev => {
          if (dps > prev[j]) {
            const newBest = [...prev];
            newBest[j] = dps;
            return newBest;
          }
          return prev;
        });

        // update worstDPS using functional updater to avoid stale closures
        setWorstDPS(prev => {
          if (dps < prev[j]) {
            const newWorst = [...prev];
            newWorst[j] = dps;
            return newWorst;
          }
          return prev;
        });
      }
      for (let j = 0; j < totalTDO.length; j++) {
        avgTDO[j] = avgTDO[j] + totalTDO[j] / TOTAL_SIM_AMOUNT;
      }
      for (let j = 0; j < turns.length; j++) {
        avgTurns[j] = avgTurns[j] + turns[j] / TOTAL_SIM_AMOUNT;
      }
      // if cancelled while processing results, stop updating
      if (runIdRef.current !== currentRunId) {
        //console.log(`Simulation run ${currentRunId} cancelled after iteration ${i + 1}`);
        break;
      }

      setSimAmount(completedSimulations);
      setWinAmount(completedWins);
      setSimHasWon((completedWins / completedSimulations) * 100);

      setAllyStats({tdo: avgTDO, turns: avgTurns});

      if ((i + 1) % 25 === 0) {
        await yieldToBrowser();
      }
    }
    // only unset loading if this run is still the active one
    if (runIdRef.current === currentRunId) {
      if (raidMode !== "normal") setOwn({ ...ownSoloSummary(battles, RAID_TIERS[raidMode]?.hp ?? PoGoAPI.getRaidHealth(raidMode)), calculationMs: performance.now() - ownStart });
      setLoading(false);
    }
  };

  function cancelSimulation() {
    // bump run id to invalidate current run
    runIdRef.current += 1;
    reset();
    setOwn(null);
    setLoading(false);
    setSimAmount(0);
    setWinAmount(0);
    setSimHasWon(0);
    //console.log('Simulation cancelled by user or input change');
  }

  const handleSwitch = (checked: boolean, handle: any) => {
    handle(checked);
  }

  useEffect(() => {

    setTeamCount(teamCount);
    setRelobbyTime(relobbyTime);
    setAvoidCharged(avoidCharged);
    setPeopleCount(peopleCount);
    setPartyPower(partyPower);
    setEnergyResolveBug(energyResolveBug);
    
    const sp = new URLSearchParams(window.location.search);
    sp.set("can_dodge", avoidCharged.toString());
    sp.set("pokemon_team_number", teamCount.toString());
    sp.set("relobby_time", relobbyTime.toString());
    sp.set("teams_number", peopleCount.toString());
    sp.set("party_power", partyPower.toString());
    sp.set("energy_resolve_bug", energyResolveBug.toString());
    PoGoAPI.updateSearchParams(sp, pathname);
    
    setTime(0);
    setQau(0);
    setCau(0);
    setGraphic(null);
    setAttackerDamage(0);
    cancelSimulation();
  }, [teamCount, relobbyTime, avoidCharged, peopleCount, partyPower, energyResolveBug]);

  useEffect(() => {
    setTime(0);
    setQau(0);
    setCau(0);
    setGraphic(null);
    setAttackerDamage(0);
    cancelSimulation();
  } , [raidMode]);

 useEffect(() => {
    setRoles(Array(attacker.length).fill("dps")); // Default role is "dps" for all attackers
  }, [attacker]);

  const getRequiredPeople = (raidMode: string) => {
    
    return (( ((time ?? 0) / 1000) / PoGoAPI.getRaidTime(raidMode))*peopleCount).toFixed(2);
  }

  function handleRelobbyTime(value: number[]): void {
    setRelobbyTime(value[0]);
  }

  function handleTeamCount(value: number[]): void {
    setTeamCount(value[0]);
  }

  function handlePeopleCount(value: number[]): void {
    setPeopleCount(value[0]);
  }

  const serverResult = (
    <>
      {view === "beside"
        ? <ServerStatus question={question} onRetry={askServer} />
        : <ServerStatus question={question} onUseOwn={() => calculateDamage(false)} onRetry={() => calculateDamage(true)} />}
      {answer && (
        <>
          <SoloComparison
            own={own}
            server={serverSoloSummary(answer)}
            notes={[
              "This simulator plays one trainer alone: the number of teams, Party Power and friendship do not count in either calculation.",
              ...tankNotes(secondChargedMove, roles),
              ...stoppedEarlyNotes(answer),
              ...answer.notes,
              ...settingNotes({ friendship: 0, pokemonIds: attacker.map((p: any) => p.pokemonId), trainers: 1, adventureEffect: boost }),
            ]}
          />
          <div className="mt-4 rounded-lg border border-gray-400 p-3 text-sm">
            <p className="font-semibold pb-2">Your Pokémon in one typical battle on the Pokebattler server ({answer.typicalBattle.won ? "won" : "not won in time"})</p>
            <table className="w-full text-left tabular-nums">
              <thead><tr><th className="font-normal">Pokémon</th><th className="font-normal">Damage</th><th className="font-normal">DPS</th><th className="font-normal">Fainted</th></tr></thead>
              <tbody>
                {answer.typicalBattle.pokemon.map((p) => (
                  <tr key={p.slot} className="border-t border-gray-400/40">
                    <th scope="row" className="py-1 pr-2 font-semibold">{PoGoAPI.getPokemonNamePB(p.pokemonId, allEnglishText)}</th>
                    <td>{p.damage}</td><td>{p.dps.toFixed(1)}</td><td>{p.deaths}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {answer.battle && (
              <WatchBattle
                battle={{ ...answer.battle, hp: [fullHp(attacker, attackerStats)] }}
                boss={defender}
                bossTitle={PoGoAPI.raidSurname(raidMode) + " Raid Boss"}
                allEnglishText={allEnglishText}
              />
            )}
          </div>
          {view !== "beside" && !loading && simAmount === 0 && (
            <Button onClick={() => calculateDamage(false)} className="w-full py-2 mt-4 text-white bg-primary rounded-lg">
              Compare with {TOTAL_SIM_AMOUNT} battles of PokéChespin
            </Button>
          )}
        </>
      )}
    </>
  );

  return (
    <>
      <Button onClick={() => calculateDamage()} className="w-full py-2 text-white bg-primary rounded-lg">
        Simulate
      </Button>
      <div className="italic  text-sm my-2 space-y-2 flex flex-col">
        <p>Set custom relobby time ({relobbyTime} seconds):</p>
        <Slider onValueChange={(value) => handleRelobbyTime(value)} value={[relobbyTime]} max={10} step={1} min={1} className="w-[60%] mb-1" color="bg-blue-700"/>
        {attacker.map((attackerPokemon: any, index: number) => (
          <div key={index} className="flex flex-col space-y-1">
          <p>Role for #{index + 1}</p>
          <select
            value={roles[index] || ""}
            onChange={(e) => {
              const newRoles = [...roles];
              newRoles[index] = e.target.value;
              setRoles(newRoles);
            }}
            className="w-[60%] mb-1 rounded-lg border border-gray-300 p-2 bg-gray-50 text-gray-900 focus:border-blue-500 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:placeholder-gray-400 dark:focus:border-blue-500 dark:focus:ring-blue-500"
          >
            <option value="dps">DPS</option>
            <option value="ct">Catch Tank</option>
            <option value="dpsd">DPS (Charged Move Dodging)</option>
          </select>
          </div>
        ))}
        {view !== "off" && roles.includes("ct") && (
          <label className="flex flex-col space-y-1">
            <span>On the Pokebattler server a Catch Tank stays</span>
            <select
              value={stay}
              onChange={(e) => setStay(e.target.value === "worth" ? "worth" : Number(e.target.value))}
              className="w-full mb-1 rounded-lg border border-gray-300 p-2 bg-gray-50 text-gray-900 focus:border-blue-500 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:focus:border-blue-500 dark:focus:ring-blue-500"
            >
              <option value="worth">while it does more damage than the Pokémon it relieved</option>
              <option value="0">only until its charged attack is used, if it is ready</option>
              {[1, 2, 3, 4, 6, 8].map((n) => <option key={n} value={n}>for up to {n} fast attack{n > 1 ? "s" : ""} to reach its charged attack</option>)}
            </select>
          </label>
        )}
      </div>
      {view !== "beside" && serverResult}
      {loading && (
        <div className="flex flex-col items-center justify-center space-y-2 mt-4">
          <Image unoptimized src="https://i.imgur.com/aIGLQP3.png" alt="Favicon" className="inline-block mr-2 favicon" width={32} height={32} />
          <p className=" text-lg">Loading...</p>
          <Progress value={100 * simAmount / TOTAL_SIM_AMOUNT} className="w-full" color="bg-grass" />
        </div>
      )}
      {!loading && (view === "beside" || question.status === "idle" || answer) && (
        <div className="mt-4 space-y-4">
          {simAmount > 0 ? (
          <>
            {(answer || view === "beside") && <p className="font-semibold">PokéChespin, {simAmount} battles:</p>}
            <p>
              {simHasWon.toFixed(2)}% of simulations resulted in your team winning the raid. {winAmount} out of {simAmount} simulations were won in the process.
            </p>
            <p>
              These are the stats of your Pokémon on average:
            </p>
            {allyStats.tdo.map((tdo, index) => (
              <div key={index} className="p-4 border rounded-lg">
                <div className="flex flex-row items-center justify-between mb-2">
                  <h3 className="text-lg font-semibold">{PoGoAPI.getPokemonNamePB(attacker[index]?.pokemonId, allEnglishText)}</h3>                  
                  <Badge className={""+basiccolors[index % colors.length]+" text-white"}></Badge>
                </div> 
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-row items-center space-x-2">
                    <p className="text-xs">Average Damage Contribution: </p>
                    <Badge>{(Math.min(100, (tdo / PoGoAPI.getRaidHealth(raidMode)) * 100)).toFixed(2)}%</Badge> 
                  </div>
                  <div className="space-y-2">
                    <div className="flex flex-row w-full items-justify-between space-x-2">
                      <p className="text-xs">Average TDO: </p>
                      <Badge>{tdo.toFixed(2)}</Badge>
                    </div>
                    <div className="flex flex-row items-center space-x-2">
                      <p className="text-xs">Average DPS: </p>
                      <Badge>{(tdo / allyStats.turns[index]).toFixed(2)}</Badge>
                    </div>
                  </div>
                  
                </div>
              </div>
            ))}
            {bestLog && (
              <div className="p-2 border rounded-lg">
                <h3 className="text-lg font-semibold">Best Simulation Log</h3>
                <Button onClick={() => setShowLog(!showLog)} className="w-full py-2 mb-2 text-white bg-red-600 rounded-lg mt-2">
                  {showLog ? "Hide Log" : "Show Log"}
                </Button>
                {showLog && bestLog.map((entry: any, index: number) => (
                  <div key={index} className={"flex space-y-1 " + (index % 2 === 0 ? " bg-gray-500/10" : " ") + (dataShow === entry.turn ? " flex-col" : "")}>
                    <button className="z-index-2 relative w-full flex" onClick={() => setDataShow(dataShow === entry.turn ? null : entry.turn)} >
                      <p className="ml-1 text-left"><strong>{entry.turn}s:</strong> {entry.allyMessage && <span className="text-xs">{(entry.allyMessage == bestLog[index-1]?.allyMessage && !(entry.allyMessage.startsWith("Your Pokémon used") && bestLog[index].enemyHP !== bestLog[index-1].enemyHP)) ? "..." : entry.allyMessage}</span>}</p>
                      <p className={"text-sm absolute "+(entry.enemyMessage.startsWith("The Raid Boss prepares") ? "text-gray-500 absolute right-0 top-0" : textTypeColor(entry.currentEnemySelectedType)+" absolute right-0 top-0 font-bold")}>{(entry.enemyMessage == "Move being prepared...") ? "" : (entry.enemyMessage.startsWith("The Raid Boss prepares")  ? "|" : "O")}</p>
                      {entry.allyMessage != "Relobbying..." && (
                        <div className={" rounded-l absolute left-0 top-0 w-[50%] h-full bg-gradient-to-r "+colors[entry.activeAllyIndex % colors.length]+" to-transparent opacity-30"}/>
                      )}
                    </button>
                    {dataShow === entry.turn && (
                      <div className={"p-2 " + opaqueColors[entry.activeAllyIndex % colors.length] + " text-white"}>
                        <p className="text-sm">Current Pokémon: {PoGoAPI.getPokemonNamePB(attacker[entry.activeAllyIndex].pokemonId, allEnglishText)}</p>
                        <p className="text-sm"><strong>Ally HP:</strong> {entry.allyHP} {entry.lastDamageReceivedFromEnemy != 0 && <span className="text-xs">(-{entry.lastDamageReceivedFromEnemy})</span>}</p>
                        <div className="w-full relative h-2 rounded-full bg-gray-500">
                          <Progress value={parseFloat(entry.allyHP)/parseFloat(entry.allyHP.split("/")[1]) * 100} className="w-full absolute top-0 left-0 z-10 bg-transparent dark:bg-transparent" color={hpColor(parseFloat(entry.allyHP)/parseFloat(entry.allyHP.split("/")[1]))} />
                          <Progress value={(parseFloat(entry.allyHP)+entry.lastDamageReceivedFromEnemy)/parseFloat(entry.allyHP.split("/")[1]) * 100} className="w-full absolute top-0 left-0" color={"bg-orange-500"} />
                        </div>
                        <p className="text-xs">Ally Energy: {entry.allyEnergy}</p>
                        <p className="text-sm"><strong>Enemy HP:</strong> {entry.enemyHP}</p>
                        <div className="w-full relative h-2 rounded-full bg-gray-500">
                          <Progress value={parseFloat((parseFloat(entry.enemyHP)/parseFloat(entry.enemyHP.split("/")[1])).toFixed(2)) * 100} className="w-full absolute top-0 left-0 z-10 bg-transparent dark:bg-transparent" color={enemyHpColor(parseFloat(entry.enemyHP)/parseFloat(entry.enemyHP.split("/")[1]))} />
                          <Progress value={parseFloat(((parseFloat(entry.enemyHP)+entry.lastDamageDoneToEnemy)/parseFloat(entry.enemyHP.split("/")[1])).toFixed(2)) * 100} className="w-full absolute top-0 left-0" color={"bg-orange-500"} />
                        </div>
                        <p className="text-xs pt-2">DPS: {(((parseFloat(entry.enemyHP.split("/")[1]))-parseFloat(entry.enemyHP))/ entry.turn).toFixed(2)}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
          ) : (view === "beside" || !answer) && (
          <p>
            No simulations run yet. Click the simulate button to start.
          </p>
          )}
        </div>
      )}
      {view === "beside" && serverResult}
    </>
  );
}
