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
  const [loading, setLoading] = useState<boolean>(false);
  const [visibleEntries, setVisibleEntries] = useState(50);
  const [peopleCount, setPeopleCount] = useState<number>(parseInt(searchParams.get("teams_number") ?? "1"));
  const [partyPower, setPartyPower] = useState<boolean>(searchParams.get("party_power") === "true");
  const [energyResolveBug, setEnergyResolveBug] = useState<boolean>(searchParams.get("energy_resolve_bug") === "true");

  const view = usePieceView(peopleCount > 1 ? "raidSeveralTeams" : "raidOneTeam");
  const { question, run, reset } = useServerQuestion<RaidAnswer>("raid");
  // Whose battle the result below shows, and the numbers of both.
  const [shown, setShown] = useState<RaidAnswer | null>(null);
  const [own, setOwn] = useState<SimulationSummary | null>(null);

  const forgetResults = () => {
    reset();
    setShown(null);
    setOwn(null);
  };

  useEffect(() => {
    setTime(0);
    forgetResults();
  }, [view]);
  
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

  useEffect(() => {
    setTime(0);
    setRelobby(0);
    setQau(0);
    setCau(0);
    setGraphic(null);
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

  const settingsForServer = () => ({ attacker, defender, quickMove, chargedMove, quickMoveDefender, chargedMoveDefender, attackerStats, defenderStats, raidMode, bonusAttacker, boost, relobbyTime, peopleCount, partyPower, avoidCharged, energyResolveBug });

  const askServer = () => run(async (options) => simulateRaid(raidFromPage(settingsForServer()), options));
  // PokéChespin's result is the one on the page; the server's stands beside it when it comes.
  const beside = view === "beside" && question.status === "done" ? question.answer : null;
  const server = shown ?? beside;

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
        return 
      }
    }
    setLoading(true);
    // Both should have the same weather boost.
    const defenderBonusesMod = [bonusAttacker[0][0], bonusDefender[1], raidMode === "normal" ? bonusDefender[2] : false, raidMode === "normal" ? bonusDefender[3] : 0];
    setTime(0);
    setShown(null);
    setOwn(null);
    const answer = useServer ? await askServer() : null;
    if (useServer && !answer) {
      setLoading(false);
      return;
    }
    if (!useServer) {
      if (view === "beside" && raidMode !== "normal") void askServer();
      else reset();
    }
    const ownStart = performance.now();
    const {time, attackerQuickAttackUses, attackerChargedAttackUses, defenderQuickAttackUses, defenderChargedAttackUses, battleLog, attackerFaints, attackerDamage, neededRelobbies} = 
      await PoGoAPI.advancedSimulationMultiTeam(attacker, defender, quickMove, chargedMove, quickMoveDefender, chargedMoveDefender, attackerStats, defenderStats, raidMode, bonusAttacker, defenderBonusesMod, teamCount, allTypes, avoidCharged, relobbyTime, raidMode.endsWith("shadow"), peopleCount, partyPower, boost, energyResolveBug);
    setLoading(false);
    setVisibleEntries(50);
    const calculationMs = performance.now() - ownStart;
    if (raidMode !== "normal") setOwn({ ...ownRaidSummary({ time, attackerDamage, attackerFaints, neededRelobbies }, raidMode, peopleCount), calculationMs });
    if (answer) {
      setShown(answer);
      setRelobby(answer.relobbies);
      setTime(answer.timeToWinMs);
      setFaints(answer.deaths);
      setGraphic(answer.typicalBattle.log);
      setAttackerDamage(answer.bossHp);
      return;
    }
    setRelobby(neededRelobbies);
    setTime(time);
    setQau({attackerQuickAttackUses, defenderQuickAttackUses});
    setCau({attackerChargedAttackUses, defenderChargedAttackUses});
    setFaints(attackerFaints);
    setGraphic(battleLog);
    setAttackerDamage(attackerDamage);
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

  return (
    <>
      <Button onClick={() => calculateDamage()} className="w-full py-2 text-white bg-primary rounded-lg">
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
      {view === "beside"
        ? <ServerStatus question={question} onRetry={askServer} />
        : <ServerStatus question={question} onUseOwn={() => calculateDamage(false)} onRetry={() => calculateDamage(true)} />}
      {!loading && time !== 0 && raidMode !== "normal" && view !== "off" && (server || own) && (
        <EngineComparison
          results={[own, server].filter((s): s is SimulationSummary => s !== null)}
          notes={server ? [
            "PokéChespin plays one random battle each time, so its numbers change a little with every simulation.",
            ...stoppedEarlyNotes(server),
            ...server.notes,
            ...settingNotes({ friendship: Number(bonusAttacker[0][3]) || 0, pokemonIds: attacker.map((p: any) => p.pokemonId), trainers: peopleCount, adventureEffect: boost }),
            ...(energyResolveBug && avoidCharged ? ['With dodging, the "Energy Resolve Bug" counts only in the PokéChespin calculation.'] : []),
          ] : []}
        />
      )}
      {!loading && time !== 0 && raidMode !== "normal" && view !== "off" && server?.battle && (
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
            This team takes {((time ?? 0) / 1000).toFixed(1)} seconds to defeat {raidMode === "normal" ? "" : raidSurname(raidMode) + " Raid Boss"} <span className="font-bold">{PoGoAPI.getPokemonNamePB(defender.pokemonId, allEnglishText)}</span> under {bonusAttacker[0][0].toLowerCase().replaceAll("_", " ")} weather and Friendship Level {bonusAttacker[0][3]} bonus{partyPower && (peopleCount > 1) && " with Party Power activated"}{boost === "blade" && " with Behemoth Blade Adventure Effect"}{boost === "bash" && " with Behemoth Bash Adventure Effect"}.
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
            The simulation  {avoidCharged ? "takes" : "does not take"}  into consideration the use of dodges. Changing a Pokémon when it faints takes 1 second, and relobbying when all team members faint takes {relobbyTime} seconds in this simulation.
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
        {graphic && (
          <Card className="mt-4">
            <CardHeader>
              <CardTitle>Attack Sequence</CardTitle>
              {shown && <CardDescription>One typical battle on the Pokebattler server ({shown.typicalBattle.won ? "won" : "not won in time"}), not the average of all {shown.battles}.</CardDescription>}
              <CardDescription>Showing {visibleEntries > graphic.length ? graphic.length : visibleEntries} of {graphic.length} steps.</CardDescription>
            </CardHeader>
            <CardContent>
              <CardDescription>
                <div className="flex flex-col space-y-4">
                  {graphic.slice(0, visibleEntries).map((item: any, index: number) => (
                    item.damage ? (
                      <div key={index} className={"grid grid-cols-2 space-x-7" + (item.attacker === "attacker" ? (item.partypower ? " bg-green-200 shadow-lg shadow-cyan-500 ring" : " bg-green-200") : " bg-red-200") + " p-2 rounded-xl"}>
                        <div className="flex flex-col space-y-1">
                          <Badge className="opacity-90"><p className="text-sm text-slate-400">Time {(item.turn / 1000).toFixed(1)}s</p></Badge>
                          <p className="text-sm  ">Attacker: <span className="font-extrabold">{PoGoAPI.getPokemonNamePB((item.attacker === "attacker" ? attacker[item.currentAttackerIndex].pokemonId : defender.pokemonId), allEnglishText)}</span></p>
                          <Progress className="w-full" value={(Math.floor(item.health - item.stackedDamage) * (100 / item.health))} max={Math.floor(item.health)} />HP: {Math.floor(item.health - item.stackedDamage > 0 ? item.health - item.stackedDamage : 0)} / {Math.floor(item.health)}
                        </div>
                        <div className="flex flex-col space-y-1">
                          <Badge className="opacity-90" variant="default"><p className={"text-sm " + (item.move.endsWith("_FAST") ? "text-slate-400" : "text-red-300")}>Move: {PoGoAPI.getMoveNamePB(item.move, allEnglishText)}</p></Badge>
                          <p className="text-sm ">Damage: <span className="font-extrabold">{item.damage}</span></p>
                          <p className="text-sm ">Energy: <span className="font-extrabold">{item.energy}</span></p>
                        </div>
                      </div>
                    ) : (
                      <div key={index} className={"grid grid-cols-2 space-x-7 space-y-3 bg-slate-200 p-2 rounded-lg"}>
                        <div className="flex flex-col space-y-1">
                          <Badge className="opacity-90"><p className="text-sm text-slate-400">Time {(item.turn / 1000).toFixed(1)}s</p></Badge>
                          <p className="text-sm  font-extrabold">{PoGoAPI.getPokemonNamePB((item.attacker === "attacker" ? (item.purifiedgem ? ("GEM") : (attacker[item.currentAttackerIndex]?.pokemonId)) : defender.pokemonId), allEnglishText)}</p>
                        </div>
                        <div className="flex flex-col space-y-1">
                          {(item.relobby === true || item.relobby === false) ? 
                            (<p className="text-sm ">
                              {(item.relobby ? "All party fainted. Relobby is needed." : 
                            (item.attacker == "attacker" ? "Attacker has fainted." : "Raid Boss has fainted."))}</p>) : 
                            (<></>)}
                          {item.dodge ? 
                            (<p className="text-sm ">{(item.dodge ? "Attacker dodges the next attack." : "")}</p>) : 
                            (item.purifiedgem ? "Purified Gem used." : 
                              item.subdued ? "Defender Pokémon Subdued." :
                               item.enraged ? "Defender Pokémon Enraged." : ""
                            )}
                          <p className="text-sm ">{(item.tdo ? ("TDO: " + item.tdo) : "")}</p>
                        </div>
                      </div>
                    )
                  ))}
                </div>
                {visibleEntries < graphic.length ? (
                  <button onClick={loadMoreEntries} className="w-full py-2 text-white bg-primary rounded-lg mt-4">
                    Load More
                  </button>
                ) : (
                  graphic.length > 50 ? (
                    <button onClick={showLessEntries} className="w-full py-2 text-white bg-primary rounded-lg mt-4">
                      Set to 50 entries
                    </button>
                  ) : (<></>)
                )}
              </CardDescription>
            </CardContent>
          </Card>
        )}
        </div>
      )}
    </>
  );
}
