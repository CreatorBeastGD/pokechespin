"use client";

import { useState, useEffect } from "react";
import { PoGoAPI } from "../../lib/PoGoAPI";
import { Button } from "./ui/button";
import { Badge } from "@/components/ui/badge"
import { CardHeader, Card, CardTitle, CardContent, CardDescription } from "./ui/card";
import { Switch } from "./ui/switch";
import { Progress } from "./ui/progress";
import { Slider } from "./ui/slider";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { Calculator } from "../../lib/calculations";
import { fullHp, ownRaidSummary, raidFromPage, settingNotes, simulateRaid, stoppedEarlyNotes, type RaidAnswer, type SimulationSummary } from "../../lib/pokebattler";
import { usePieceView, useServerQuestion } from "./use-engine";
import { EngineComparison, ServerStatus } from "./engine";
import { WatchBattle } from "./watch-battle";

export default function CalculateButtonSimulateAdvanced({
  attacker,
  defender,
  quickMove,
  chargedMove,
  quickMoveDefender,
  chargedMoveDefender,
  attackerStats,
  defenderStats,
  raidMode,
  bonusAttacker,
  bonusDefender,
  allEnglishText,
  boost = "none",
  allTypes
}: {
  attacker: any;
  defender: any;
  quickMove: any;
  chargedMove: any;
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
  
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const [time, setTime] = useState<number>(0);
  const [relobby, setRelobby] = useState<number>(0);
  const [qau, setQau] = useState<any | null>({ attackerQuickAttackUses: 0, defenderQuickAttackUses: 0 });
  const [cau, setCau] = useState<any | null>({ attackerChargedAttackUses: 0, defenderChargedAttackUses: 0 });
  const [graphic, setGraphic] = useState<any | null>(null);
  const [faints, setFaints] = useState<any | null>(null);
  const [teamCount, setTeamCount] = useState<number>(parseInt(searchParams.get("pokemon_team_number") ?? "6"));
  const [relobbyTime, setRelobbyTime] = useState<number>(parseInt(searchParams.get("relobby_time") ?? "8"));
  const [avoidCharged, setAvoidCharged] = useState<boolean>(searchParams.get("can_dodge") === "true");
  const [attackerDamage, setAttackerDamage] = useState<number>(0);
  const [simulationSuccess, setSimulationSuccess] = useState<boolean>(false);
  const [bestLog, setBestLog] = useState<any[] | null>(null);
  const [showLog, setShowLog] = useState<boolean>(false);
  const [dataShow, setDataShow] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [visibleEntries, setVisibleEntries] = useState(50);
  const [peopleCount, setPeopleCount] = useState<number>(parseInt(searchParams.get("teams_number") ?? "1"));
  const [partyPower, setPartyPower] = useState<boolean>(searchParams.get("party_power") === "true");
  const [energyResolveBug, setEnergyResolveBug] = useState<boolean>(searchParams.get("energy_resolve_bug") === "true");

  // PokéChespin's result is the one on the page; the Pokebattler server's stands beside it when it comes.
  const beside = usePieceView(peopleCount > 1 ? "raidSeveralTeams" : "raidOneTeam") !== "off" && raidMode !== "normal";
  const { question, run, reset } = useServerQuestion<RaidAnswer>("raid");
  const [own, setOwn] = useState<SimulationSummary | null>(null);
  const server = question.status === "done" ? question.answer : null;
  const askServer = () => run(async (options) => simulateRaid(raidFromPage({ attacker, defender, quickMove, chargedMove, quickMoveDefender, chargedMoveDefender, attackerStats, defenderStats, raidMode, bonusAttacker, boost, relobbyTime, peopleCount, partyPower, avoidCharged, energyResolveBug }), options));
  const forgetResults = () => {
    reset();
    setOwn(null);
  };

  const colors = ["from-red-500", "from-blue-500", "from-green-500", "from-yellow-500", "from-purple-500", "from-pink-500"];
  const opaqueColors = ["bg-red-500/20", "bg-blue-500/20", "bg-green-500/20", "bg-yellow-500/20", "bg-purple-500/20", "bg-pink-500/20"];
  const typeColors: Record<string, string> = {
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

  const loadMoreEntries = () => {
    setVisibleEntries(prev => prev + 50);
  };

  const showLessEntries = () => {
    setVisibleEntries(50);
  }

  const textTypeColor = (type: string | null) => typeColors[type ?? ""] || "text-gray-500";
  const hpColor = (percentage: number) => percentage > 0.5 ? "bg-green-500" : percentage > 0.2 ? "bg-yellow-500" : "bg-red-500";
  const enemyHpColor = (percentage: number) => percentage > 0.5 ? "bg-green-500" : percentage > 0.25 ? "bg-yellow-500" : "bg-red-500";

  const hpPercentage = (hp: string) => {
    const [current, maximum] = hp.split("/").map(Number);
    return maximum > 0 ? Math.max(0, Math.min(100, current / maximum * 100)) : 0;
  };

  useEffect(() => {
    setTime(0);
    setRelobby(0);
    setQau(0);
    setCau(0);
    setGraphic(null);
    setSimulationSuccess(false);
    setBestLog(null);
    setShowLog(false);
    setDataShow(null);
    forgetResults();

  }, [attacker, defender, quickMove, chargedMove, bonusAttacker, bonusDefender, attackerStats, defenderStats, raidMode, quickMoveDefender, chargedMoveDefender, boost]);

  const raidSurname = (raidMode: string) => {
    if (raidMode === "raid-t1") {
      return "Tier 1";
    } else if (raidMode === "raid-t3") {
      return "Tier 3";
    } else if (raidMode === "raid-t4") {
      return "Tier 4";
    } else if (raidMode === "raid-mega") {
      return "Mega";
    } else if (raidMode === "raid-t5") {
      return "Tier 5";
    } else if (raidMode === "raid-elite") {
      return "Elite";
    } else if (raidMode === "raid-primal") {
      return "Primal";
    } else if (raidMode === "raid-t7-supermega") {
      return "Super Mega";
    } else if (raidMode === "raid-mega-leg") {
      return "Mega Legendary";
    } else if (raidMode === "raid-t1-shadow") {
      return "Tier 1 Shadow";
    } else if (raidMode === "raid-t3-shadow") {
      return "Tier 3 Shadow";
    } else if (raidMode === "raid-t5-shadow") {
      return "Tier 5 Shadow";
    } else {
      return "Normal";
    }
  }

  const calculateDamage = async () => {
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
        return 
      }
    }
    setBestLog(null);
    setShowLog(false);
    setDataShow(null);
    setLoading(true);
    // Both should have the same weather boost.
    const defenderBonusesMod = [bonusAttacker[0][0], bonusDefender[1], raidMode === "normal" ? bonusDefender[2] : false, raidMode === "normal" ? bonusDefender[3] : 0];
    forgetResults();
    if (beside) void askServer();
    const ownStart = performance.now();
    const {time, attackerQuickAttackUses, attackerChargedAttackUses, defenderQuickAttackUses, defenderChargedAttackUses, battleLog, attackerFaints, attackerDamage, neededRelobbies, success, statusLog} =
      await PoGoAPI.advancedSimulationMultiTeam(attacker, defender, quickMove, chargedMove, quickMoveDefender, chargedMoveDefender, attackerStats, defenderStats, raidMode, bonusAttacker, defenderBonusesMod, teamCount, allTypes, avoidCharged, relobbyTime, raidMode.endsWith("shadow"), peopleCount, partyPower, boost, energyResolveBug);
    const calculationMs = performance.now() - ownStart;
    if (beside) setOwn({ ...ownRaidSummary({ time, attackerDamage, attackerFaints, neededRelobbies, success }, raidMode, peopleCount), calculationMs });
    setLoading(false);
    setVisibleEntries(50);
    setRelobby(neededRelobbies);
    setTime(time);
    setQau({attackerQuickAttackUses, defenderQuickAttackUses});
    setCau({attackerChargedAttackUses, defenderChargedAttackUses});
    setFaints(attackerFaints);
    setGraphic(battleLog);
    setBestLog(statusLog);
    setAttackerDamage(attackerDamage);
    setSimulationSuccess(success);
  };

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
    setRelobby(0);
    forgetResults();
  }, [teamCount, relobbyTime, avoidCharged, peopleCount, partyPower, energyResolveBug]);

  useEffect(() => {
    setTime(0);
    setRelobby(0);
    setQau(0);
    setCau(0);
    setGraphic(null);
    setAttackerDamage(0);
  } , [raidMode]);

  const getRequiredPeople = (raidMode: string) => {
    if (simulationSuccess) {
        return (( ((time ?? 0) / 1000) / PoGoAPI.getRaidTime(raidMode))*peopleCount).toFixed(3);
    } else {
        return (Calculator.getRaidBossHP(raidMode) / (Calculator.getRaidBossHP(raidMode) - bestLog![bestLog!.length - 1].enemyHP.split("/")[0])).toFixed(3);
    }
    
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

  return (
    <>
      <Button onClick={calculateDamage} className="w-full py-2 text-white bg-primary rounded-lg">
        Simulate
      </Button>
      <div className="italic  text-sm my-2 space-y-2 flex flex-col">
        <p><Switch onCheckedChange={(checked) => handleSwitch(checked, setAvoidCharged)} checked={avoidCharged} /> Try to dodge charged attacks if attacker doesn't faint. (75% damage reduction)</p>
        <p><Switch onCheckedChange={(checked) => handleSwitch(checked, setPartyPower)} checked={partyPower}/> Use Party Power {peopleCount === 1 && ("(Not available for 1 team)")}</p>
        <p><Switch onCheckedChange={(checked) => handleSwitch(checked, setEnergyResolveBug)} checked={energyResolveBug}/> Energy Resolve Bug</p>
        <p>Set custom relobby time ({relobbyTime} seconds):</p>
        <Slider onValueChange={(value) => handleRelobbyTime(value)} value={[relobbyTime]} max={10} step={1} min={1} className="w-[60%] mb-1" color="bg-blue-700"/>
        <p>Set number of teams ({peopleCount}): </p>
         <div className="flex flex-row items-center space-x-2">
          <Slider onValueChange={(value) => handlePeopleCount(value)} value={[peopleCount]} max={20} step={1} min={1} className="w-[60%] mb-1" color="bg-blue-700"/>
          <button onClick={() => handlePeopleCount([peopleCount == 1 ? peopleCount : peopleCount - 1])}  className="text-xs text-white red px-4 py-1 rounded">–</button>
          <button onClick={() => handlePeopleCount([peopleCount == 20 ? peopleCount : peopleCount + 1])} className="text-xs text-white green px-4 py-1 rounded">+</button>
        </div>
      </div>
      {loading && (
        <div className="flex flex-col items-center justify-center space-y-2 mt-4">
          <Image unoptimized src="https://i.imgur.com/aIGLQP3.png" alt="Favicon" className="inline-block mr-2 favicon" width={32} height={32} />
          <p className=" text-lg">Loading...</p>
        </div>
      )}
      {beside && <ServerStatus question={question} onRetry={askServer} />}
      {beside && !loading && time !== 0 && (server || own) && (
        <EngineComparison
          results={[own, server].filter((s): s is SimulationSummary => s !== null)}
          notes={server ? [
            "PokéChespin plays one random battle each time, so its numbers change a little with every simulation.",
            "PokéChespin takes a Pokémon out when it would faint before its next charged attack. On Pokebattler it stays in, so more Pokémon faint there.",
            ...stoppedEarlyNotes(server),
            ...server.notes,
            ...settingNotes({ friendship: Number(bonusAttacker[0][3]) || 0, pokemonIds: attacker.map((p: any) => p.pokemonId), trainers: peopleCount, adventureEffect: boost }),
            ...(energyResolveBug && avoidCharged ? ['With dodging, the "Energy Resolve Bug" counts only in the PokéChespin calculation.'] : []),
          ] : []}
        />
      )}
      {beside && !loading && time !== 0 && server?.battle && (
        <WatchBattle
          battle={{ ...server.battle, hp: Array(peopleCount).fill(fullHp(attacker, attackerStats)) }}
          boss={defender}
          bossTitle={PoGoAPI.raidSurname(raidMode) + " Raid Boss"}
          allEnglishText={allEnglishText}
        />
      )}
      {!loading && time !== 0 && attacker && defender && quickMove && chargedMove && quickMoveDefender && chargedMoveDefender && (
        <div className="mt-4 space-y-4">
          <p>
            {simulationSuccess ? "This team defeats" : "This team fails to defeat"} {raidMode === "normal" ? "" : raidSurname(raidMode) + " Raid Boss"} <span className="font-bold">{PoGoAPI.getPokemonNamePB(defender.pokemonId, allEnglishText)}</span> {simulationSuccess ? "in" : "within"} {((time ?? 0) / 1000).toFixed(1)} seconds under {bonusAttacker[0][0].toLowerCase().replaceAll("_", " ")} weather{peopleCount > 1 && ` and Friendship Level ${bonusAttacker[0][3]} bonus`}{partyPower && (peopleCount > 1) && " with Party Power activated"}{boost === "blade" && " with Behemoth Blade Adventure Effect"}{boost === "bash" && " with Behemoth Bash Adventure Effect"}.
          </p>
          
          <p>
            This team deals an average TDO (Total Damage Output) of {((attackerDamage / (faints === 0 ? 1 : faints+1))/peopleCount).toFixed(2)} damage to the Raid Boss and an average DPS of {((attackerDamage / ((time ? time : 0) / 1000))/peopleCount).toFixed(2)}.
          </p>

          <p>
            This team will need to relobby {relobby} time{relobby === 1 ? "" : "s"}.
          </p>
          {raidMode == "normal" ? (
            <></>
          ) : (<p>
            {getRequiredPeople(raidMode)} people are estimated to be required to defeat {raidMode === "normal" ? "" : raidSurname(raidMode) + " Raid Boss"} <span className="font-bold">{(bonusDefender[1] === true&& raidMode === "normal") ? "Shadow " : ""}{PoGoAPI.getPokemonNamePB(defender.pokemonId, allEnglishText)}</span> in the given time with these given conditions. ({PoGoAPI.getRaidTime(raidMode)} seconds.)
          </p>)}
          
          <p className="text-sm  italic">
            This simulation takes in consideration a team of {attacker.length} Pokémon casting a Charged Attack whenever is possible. This is not the only available simulation, since {PoGoAPI.getPokemonNamePB(defender.pokemonId, allEnglishText)}'s attacking patterns are random.
          </p>
          <p className="text-sm  italic">
            The simulation  {avoidCharged ? "takes" : "does not take"}  into consideration the use of dodges. Changing a Pokémon when it faints doesnt consume any turn, and relobbying when all team members faint takes {relobbyTime} seconds in this simulation.
          </p>
          {avoidCharged && (
            <p className="text-sm  italic">
              The simulation takes into consideration that the attacker will dodge the next Charged Attack if it doesn't faint. This will reduce the damage taken by 75%.
            </p>
          )}
          {raidMode.endsWith("shadow") && (
            <p className="text-sm  italic">
              The simulation takes into consideration that the defender Pokémon can enrage. 8 purified gems need to be used in order to subdue an enraged Pokémon. {peopleCount === 1 ? "Using 8 purified gems while raiding solo is not possible (MAX. 5)" : ""}
            </p>
            )}
          {partyPower && peopleCount > 1 && (
            <p className="text-sm  italic">
              The simulation takes into consideration the Party Power feature, which will double the damage of the next Charged Attack after {peopleCount === 2 ? 18 : peopleCount === 3 ? 9 : 6} Fast Attacks are used.
            </p>
          )}
        {bestLog && (
          <div className="p-2 border rounded-lg">
            <h3 className="text-lg font-semibold">Simulation Log</h3>
            <Button onClick={() => setShowLog(!showLog)} className="w-full py-2 mb-2 text-white bg-red-600 rounded-lg mt-2">
              {showLog ? "Hide Log" : "Show Log"}
            </Button>
            {showLog && bestLog.map((entry: any, index: number) => {
              const colorIndex = entry.activeAllyIndex % colors.length;
              const previousEntry = bestLog[index - 1];
              const allyPercentage = hpPercentage(entry.allyHP);
              const enemyPercentage = hpPercentage(entry.enemyHP);
              const allyValues = entry.allyHP.split("/").map(Number);
              const enemyValues = entry.enemyHP.split("/").map(Number);
              const allyBeforeDamage = allyValues[1] > 0
                ? Math.min(100, (allyValues[0] + entry.lastDamageReceivedFromEnemy) / allyValues[1] * 100)
                : 0;
              const enemyBeforeDamage = enemyValues[1] > 0
                ? Math.min(100, (enemyValues[0] + entry.lastDamageDoneToEnemy) / enemyValues[1] * 100)
                : 0;
              const repeatedMessage = entry.allyMessage
                && entry.allyMessage === previousEntry?.allyMessage
                && !(entry.allyMessage.startsWith("Your Pokémon used") && entry.enemyHP !== previousEntry?.enemyHP);
              const enemyMessage = entry.enemyMessage ?? "";
              const currentDps = entry.turn > 0 && enemyValues[1] > 0
                ? ((enemyValues[1] - enemyValues[0]) / entry.turn).toFixed(2)
                : "0.00";

              return (
                <div key={`${entry.turn}-${index}`} className={"flex space-y-1 " + (index % 2 === 0 ? "bg-gray-500/10 " : "") + (dataShow === entry.turn ? "flex-col" : "")}>
                  <button className="z-index-2 relative w-full flex" onClick={() => setDataShow(dataShow === entry.turn ? null : entry.turn)}>
                    <p className="ml-1 text-left">
                      <strong>{entry.turn}s:</strong>{" "}
                      {entry.allyMessage && <span className="text-xs">{repeatedMessage ? "..." : entry.allyMessage}</span>}
                    </p>
                    <p className={"text-sm absolute right-0 top-0 " + (enemyMessage.startsWith("The Raid Boss prepares")
                      ? "text-gray-500"
                      : textTypeColor(entry.currentEnemySelectedType) + " font-bold")}>
                      {enemyMessage === "Move being prepared..." ? "" : enemyMessage.startsWith("The Raid Boss prepares") ? "|" : "O"}
                    </p>
                    {entry.allyMessage !== "Relobbying..." && (
                      <div className={"rounded-l absolute left-0 top-0 w-[50%] h-full bg-gradient-to-r " + colors[colorIndex] + " to-transparent opacity-30"} />
                    )}
                  </button>
                  {dataShow === entry.turn && (
                    <div className={"p-2 " + opaqueColors[colorIndex] + " text-white"}>
                      <p className="text-sm">Current Pokémon: {attacker[entry.activeAllyIndex]
                        ? PoGoAPI.getPokemonNamePB(attacker[entry.activeAllyIndex].pokemonId, allEnglishText)
                        : "—"}</p>
                      <p className="text-sm"><strong>Ally HP:</strong> {entry.allyHP} {entry.lastDamageReceivedFromEnemy !== 0 && <span className="text-xs">(-{entry.lastDamageReceivedFromEnemy})</span>}</p>
                      <div className="w-full relative h-2 rounded-full bg-gray-500">
                        <Progress value={allyPercentage} className="w-full absolute top-0 left-0 z-10 bg-transparent dark:bg-transparent" color={hpColor(allyPercentage / 100)} />
                        <Progress value={allyBeforeDamage} className="w-full absolute top-0 left-0" color="bg-orange-500" />
                      </div>
                      <p className="text-xs">Ally Energy: {entry.allyEnergy}</p>
                      <p className="text-sm"><strong>Enemy HP:</strong> {entry.enemyHP}</p>
                      <div className="w-full relative h-2 rounded-full bg-gray-500">
                        <Progress value={enemyPercentage} className="w-full absolute top-0 left-0 z-10 bg-transparent dark:bg-transparent" color={enemyHpColor(enemyPercentage / 100)} />
                        <Progress value={enemyBeforeDamage} className="w-full absolute top-0 left-0" color="bg-orange-500" />
                      </div>
                      <p className="text-xs pt-2">DPS: {currentDps}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        </div>
      )}
    </>
  );
}
