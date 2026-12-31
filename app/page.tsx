"use client"

import React, { useEffect, useState } from "react";
import Image from "next/image";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import SearchBarAttacker from "@/components/search-bar-attacker";
import { PoGoAPI } from "../lib/PoGoAPI";
import CalculateButton from "@/components/calculate-button";
import CalculateButtonSimulate from "@/components/calculate-button-simulate";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import CalculateButtonSimulateAdvanced from "@/components/calculate-button-advanced-simulate";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import CookieBanner from "@/components/cookie-banner";
import Navbar from "@/components/navbar";
import { Calculator } from "../lib/calculations";
import { Tabs, TabsTrigger } from "@/components/ui/tabs";
import { TabsList } from "@radix-ui/react-tabs";
import { Slider } from "@/components/ui/slider";
import CalculateButtonSimulateTurnBased from "@/components/calculate-button-turn-based";
import CalculateButtonMaxBoss from "@/components/calculate-button-maxboss";
import CalculateButtonMultiSimulateAdvanced from "@/components/calculate-button-advanced-multisim";
import { Announcement } from "@/components/Announcement";
import { Button } from "@/components/ui/button";
import { EngineSwitch } from "@/components/engine";
import { onThisSite } from "../lib/site";
import type { SlotPokemon } from "../lib/pokebox/pokemon";
import { fillSlots, writeSlot } from "../lib/pokebox/team";

export default function Home() {
    const searchParams = useSearchParams();
    const pathname = usePathname();
    const router = useRouter();

  const [numMembers, setNumMembers] = useState<number>(searchParams.get("num_pokemon") ? parseInt(searchParams.get("num_pokemon") as string) : 1);
    
  const [attackingPokemon, setAttackingPokemon] = useState<any[]>(Array(numMembers).fill(null));
  const [defendingPokemon, setDefendingPokemon] = useState<any>(null);
  const [selectedQuickMoveAttacker, setSelectedQuickMoveAttacker] = useState<any[]>(Array(numMembers).fill(null));
  const [selectedChargedMoveAttacker, setSelectedChargedMoveAttacker] = useState<any[]>(Array(numMembers).fill(null));
  const [selectedSecondChargedMoveAttacker, setSelectedSecondChargedMoveAttacker] = useState<any[]>(Array(numMembers).fill(null));
  const [selectedQuickMoveDefender, setSelectedQuickMoveDefender] = useState<any | null>(null);
  const [selectedChargedMoveDefender, setSelectedChargedMoveDefender] = useState<any | null>(null);
  const [attackerStats, setAttackerStats] = useState<any[][]>(
    Array.from({ length: numMembers }, () => [50, 15, 15, 15])
  );
  const [defenderStats, setDefenderStats] = useState<any | null>([50, 15, 15, 15]);
  const [raidMode, setRaidMode] = useState<any>("normal");
  const [bonusAttacker, setBonusAttacker] = useState<any[][]>(Array(numMembers).fill([searchParams.get("weather") || "EXTREME", false, false, 0]));
  const [bonusDefender, setBonusDefender] = useState<any[]>([searchParams.get("weather") || "EXTREME", false, false, 0]);
  const [pokemonList, setAllPokemonPB] = useState<any>(null);
  const [searchBarNames, setSearchBarNames] = useState<any>(null);
  const [allMoves, setAllMoves] = useState<any>(null);
  const [imageLinks, setImageLinks] = useState<any>(null);
  const [allEnglishText, setAllEnglishText] = useState<any>(null);
  const [allDataLoaded, setAllDataLoaded] = useState<boolean>(false);
  const [paramsLoaded, setParamsLoaded] = useState<boolean>(false);
  const [advEffect, setAdvEffect] = useState<string>("none");
  const [megaBoost, setMegaBoost] = useState<number>(1);
  const [friendship, setFriendship] = useState<number>(0);

  const [types, setTypes] = useState<any>(null);
  const [megaLevel, setMegaLevel] = useState<any[]>(Array(numMembers).fill(1));
  

  const [defenderBonusBug, setDefenderBonusBug] = useState<any>("EXTREME,false,false,0");
  const [defenderStatsBug, setDefenderStatsBug] = useState<string>("");

  const [cleared, setCleared] = useState<boolean>(true);
  
  
  const [selectedPokemonSlot, setSelectedPokemonSlot] = useState<number>(searchParams.get("slot") ? parseInt(searchParams.get("slot") as string) : 1);

  const [simpleMode, setSimpleMode] = useState<boolean>(false);

  useEffect(() => {
    if (!localStorage) return;
    setSimpleMode(localStorage.getItem("simplifyCalculationText") === "true");
  }, []);

  useEffect(() => {
    const fetchAllPokemonPB = async () => {
      setDefenderBonusBug(searchParams.get("defender_bonuses") ?? "EXTREME,false,false,0");
      //console.log("DsB", searchParams.get("defender_stats"));
      setDefenderStatsBug(searchParams.get("defender_stats") ? searchParams.get("defender_stats")! : "50,15,15,15");
      
      const pokemonlist = await PoGoAPI.getAllPokemonPB();
      //console.log("Fetched all Pokémon from PokeBattler API");

      const names = await PoGoAPI.getAllPokemonNames();
      setSearchBarNames(names);
      //console.log("Fetched all Pokémon names from API");

      const moves = await PoGoAPI.getAllMovesPB();

      //console.log("Fetched all moves from PokeBattler API");
      PoGoAPI.customMoveFixer(pokemonlist, moves);
      setAllPokemonPB(pokemonlist);
      setAllMoves(moves);

      const images = await PoGoAPI.getAllPokemonImagesPB();
      setImageLinks(images);
      //console.log(images);
      //console.log("Fetched all images from PokeBattler API");

      const text = await PoGoAPI.getAllEnglishNamesPB();
      setAllEnglishText(text);
      //console.log(text);
      //console.log("Fetched all English text from PokeBattler API");

      const allTypesData = await PoGoAPI.getTypes();
      setTypes(allTypesData);
      //console.log("Fetched all types from PokeBattler API");

      
      setAllDataLoaded(true);
    };
    fetchAllPokemonPB();
    
  }, []);

  // Limpia los params de los pokemon que no se usan.
    useEffect(() => {
      const searchParams = new URLSearchParams(window.location.search);
      searchParams.set("num_pokemon", numMembers.toString());
      searchParams.delete("slot");

      setTimeout(() => {
        for (let j = numMembers + 1; j <= 6 ; j++) {
            searchParams.delete(`attacker${j}`);
            searchParams.delete(`attacker_fast_attack${j}`);
            searchParams.delete(`attacker_cinematic_attack${j}`);
            searchParams.delete(`attacker_cinematic_attack${j}_2`);
            searchParams.delete(`attacker_stats${j}`);
            searchParams.delete(`attacker_bonuses${j}`);
        }
        PoGoAPI.updateSearchParams(searchParams);
      }, 1);
    }, [numMembers]);

  const handleNumMembersChange = (value: number[]) => {
    const newNumMembers = value[0];

    if (selectedPokemonSlot > newNumMembers)  {
      setSelectedPokemonSlot(newNumMembers);
    }

    const newAttackingPokemon = [...attackingPokemon.slice(0, newNumMembers)];
    const newSelectedQuickMoveAttacker = [...selectedQuickMoveAttacker.slice(0, newNumMembers)];
   
    const newSelectedChargedMoveAttacker = [...selectedChargedMoveAttacker.slice(0, newNumMembers)];
    const newSelectedSecondChargedMoveAttacker = [...selectedSecondChargedMoveAttacker.slice(0, newNumMembers)];

    const newAttackerStats = [...attackerStats.slice(0, newNumMembers)];
    
    const newBonusAttacker = [...bonusAttacker.slice(0, newNumMembers)];

    // Add new empty arrays if increasing the number of members
    while (newAttackingPokemon.length < newNumMembers) {
      newAttackingPokemon.push((null));
      newSelectedQuickMoveAttacker.push((null));
      newSelectedChargedMoveAttacker.push((null));
      newSelectedSecondChargedMoveAttacker.push((null));
      newAttackerStats.push(([50, 15, 15, 15]));
      newBonusAttacker.push(([bonusAttacker[0][0], false, false, 0]));
    }

    setNumMembers(newNumMembers);
    setAttackingPokemon(newAttackingPokemon);
    setSelectedQuickMoveAttacker(newSelectedQuickMoveAttacker);
    setSelectedChargedMoveAttacker(newSelectedChargedMoveAttacker);
    setSelectedSecondChargedMoveAttacker(newSelectedSecondChargedMoveAttacker);
    setAttackerStats(newAttackerStats);
    setBonusAttacker(newBonusAttacker);
  };

  useEffect(() => {
    if (allDataLoaded) {


      const newAttackingPokemon = Array.from({ length: numMembers }, (_, i) => {attackingPokemon[i] ? attackingPokemon[i] : null});
      const newSelectedQuickMoveAttacker = Array.from({ length: numMembers }, (_, i) => {selectedQuickMoveAttacker[i] ? selectedQuickMoveAttacker[i] : null});
      const newSelectedChargedMoveAttacker = Array.from({ length: numMembers }, (_, i) => {selectedChargedMoveAttacker[i] ? selectedChargedMoveAttacker[i] : null});
      const newSelectedSecondChargedMoveAttacker = Array.from({ length: numMembers }, (_, i) => {selectedSecondChargedMoveAttacker[i] ? selectedSecondChargedMoveAttacker[i] : null});
      const newAttackerStats = Array.from({ length: numMembers }, (_, i) => attackerStats[i]);
      const newBonusAttacker = Array.from({ length: numMembers }, (_, i) => bonusAttacker[i]);
      const newUrlParams = new URLSearchParams(window.location.search);
      const newMegaLevel = Array.from({ length: numMembers }, (_, i) => megaLevel[i]);


      // Old link checker
        const oldAttacker = searchParams.get("attacker");
        const oldQuickMove = searchParams.get("attacker_fast_attack");
        const oldChargedMove = searchParams.get("attacker_cinematic_attack");
        const oldAttackerStats = searchParams.get("attacker_stats");
        const oldBonusAttacker = searchParams.get("attacker_bonuses");

        if (oldAttacker) {
          newAttackingPokemon[0] = PoGoAPI.getPokemonPBByID(oldAttacker, pokemonList)[0];
        }
        if (oldQuickMove) {
          newSelectedQuickMoveAttacker[0] = PoGoAPI.getMovePBByID(oldQuickMove, allMoves);
        }
        if (oldChargedMove) {
          newSelectedChargedMoveAttacker[0] = PoGoAPI.getMovePBByID(oldChargedMove, allMoves);
        }
        if (oldAttackerStats) {
          newAttackerStats[0] = oldAttackerStats.split(",").map((stat: string) => parseFloat(stat));
        }
        if (oldBonusAttacker) {
          const bonus = oldBonusAttacker.split(",");
          newBonusAttacker[0] = bonus;
        }

        newUrlParams.delete("slot");

        if (oldAttacker) {
          newUrlParams.delete("attacker");
          newUrlParams.set(`attacker1`, oldAttacker);
        } if (oldQuickMove) {
          newUrlParams.delete("attacker_fast_attack");
          newUrlParams.set(`attacker_fast_attack1`, oldQuickMove);
        } if (oldChargedMove) {
          newUrlParams.delete("attacker_cinematic_attack");
          newUrlParams.set(`attacker_cinematic_attack1`, oldChargedMove);
        } if (oldAttackerStats) {
          newUrlParams.delete("attacker_stats");
          newUrlParams.set(`attacker_stats1`, oldAttackerStats);
        } if (oldBonusAttacker) {
          newUrlParams.delete("attacker_bonuses");
          newUrlParams.set(`attacker_bonuses1`, oldBonusAttacker);
        }

        setTimeout(() => {
          PoGoAPI.updateSearchParams(newUrlParams);
        }, 1);
      
      for (let i = 1; i <= numMembers; i++) {
        const attackerParam = searchParams.get(`attacker${i}`);
        const quickMoveParam = searchParams.get(`attacker_fast_attack${i}`);
        const chargedMoveParam = searchParams.get(`attacker_cinematic_attack${i}`);
        const secondChargedMoveParam = searchParams.get(`attacker_cinematic_attack${i}_2`);
        const statsParam = searchParams.get(`attacker_stats${i}`);
        const bonusParam = searchParams.get(`attacker_bonuses${i}`);
        const megaLevelParam = searchParams.get(`attacker_mega_level${i}`);

        //console.log("mega level param", megaLevelParam);

        if (attackerParam) {
          newAttackingPokemon[i - 1] = PoGoAPI.getPokemonPBByID(attackerParam, pokemonList)[0];
        }
        if (quickMoveParam) {
          newSelectedQuickMoveAttacker[i - 1] = PoGoAPI.getMovePBByID(quickMoveParam, allMoves);
        }
        if (megaLevelParam) {
          newMegaLevel[i - 1] = parseInt(megaLevelParam);
        }
        if (chargedMoveParam) {
          let chargedMove = PoGoAPI.getMovePBByID(chargedMoveParam, allMoves);
          chargedMove.moveId = chargedMoveParam;
          newSelectedChargedMoveAttacker[i - 1] = chargedMove;
        }
        if (secondChargedMoveParam) {
          let secondChargedMove = PoGoAPI.getMovePBByID(secondChargedMoveParam, allMoves);
          secondChargedMove.moveId = secondChargedMoveParam;
          newSelectedSecondChargedMoveAttacker[i - 1] = secondChargedMove;
        }
        if (statsParam) {
          newAttackerStats[i - 1] = statsParam.split(",").map((stat: string) => parseFloat(stat));
        }
        if (bonusParam) {
          const bonus = bonusParam.split(",");
          newBonusAttacker[i - 1] = bonus;
        }
        
      }

      setAttackingPokemon(newAttackingPokemon);
      setSelectedQuickMoveAttacker(newSelectedQuickMoveAttacker);
      setSelectedChargedMoveAttacker(newSelectedChargedMoveAttacker);
      setSelectedSecondChargedMoveAttacker(newSelectedSecondChargedMoveAttacker);
      setAttackerStats(newAttackerStats);
      setBonusAttacker(newBonusAttacker);
      setMegaLevel(newMegaLevel);
        const defender = searchParams.get("defender");
        const defenderStats = defenderStatsBug; // Man, I FUCKING love React
        //console.log("DS", defenderStatsBug);
        const bonusDefender = searchParams.get("defender_bonuses");
        const defenderFastAttack = searchParams.get("defender_fast_attack");
        const defenderChargedAttack = searchParams.get("defender_cinematic_attack");
        const weather = searchParams.get("weather");
        const raidMode = searchParams.get("raid_mode");
        const advEffect = searchParams.get("adv_effect");
        const megaBoost = searchParams.get("mega_boost");
        const friendshipBonus = searchParams.get("friendship");

        if (weather) {
          let newBonusAttacker = bonusAttacker.map((bonus, index) => {
            return [weather, bonus[1], bonus[2], bonus[3]];
          });
          if (friendshipBonus) {
            setFriendship(parseFloat(friendshipBonus));

            newBonusAttacker = bonusAttacker.map((bonus, index) => {
              return [weather, bonus[1], bonus[2], friendshipBonus];
            });
          }
          setBonusAttacker(newBonusAttacker);
        }

        if (defender) {
          const defenderPokemon = PoGoAPI.getPokemonPBByID(defender, pokemonList)[0];
          setDefendingPokemon(defenderPokemon);
        }
        if (defenderFastAttack) {
          const fastAttack = PoGoAPI.getMovePBByID(defenderFastAttack, allMoves);
          setSelectedQuickMoveDefender(fastAttack);
        }
        if (defenderChargedAttack) {
          const chargedAttack = PoGoAPI.getMovePBByID(defenderChargedAttack, allMoves);
          setSelectedChargedMoveDefender(chargedAttack);
        }
        if (defenderStats) {
          setDefenderStats(defenderStats.split(",").map((stat: string) => parseFloat(stat)));
        }
        //console.log("BD", bonusDefender);
        if (bonusDefender) {
          setBonusDefender(defenderBonusBug.split(","));
        }
        if (raidMode) {
          setRaidMode(raidMode);
        }
        if (advEffect) {
          setAdvEffect(advEffect);
        }
        if (megaBoost) {
          setMegaBoost(parseFloat(megaBoost));
        } 
        

        setParamsLoaded(true);
    }
  }, [allDataLoaded]);

  const handleAttackerSelect = (pokemon: any, slot: number) => {
    if (pokemon === null) {
      setCleared(false);
      const newSearchParams = new URLSearchParams(window.location.search);

      const newAttackingPokemon = attackingPokemon.map((p, index) => {
        if (index === slot - 1) {
          return null;
        }
        return p;
      });
      setAttackingPokemon(newAttackingPokemon);
      newSearchParams.delete(`attacker${slot}`);

      const newQuickMoveList = selectedQuickMoveAttacker.map((move, index) => {
        if (index === slot - 1) {
          return null;
        } return move;
      });
      setSelectedQuickMoveAttacker(newQuickMoveList);
      newSearchParams.delete(`attacker_fast_attack${slot}`);

      const newChargedMoveList = selectedChargedMoveAttacker.map((move, index) => {
        if (index === slot - 1) {
          return null;
        } return move;
      });
      setSelectedChargedMoveAttacker(newChargedMoveList);
      newSearchParams.delete(`attacker_cinematic_attack${slot}`);

      const newSecondChargedMoveList = selectedSecondChargedMoveAttacker.map((move, index) => {
        if (index === slot - 1) {
          return null;
        }
        return move;
      });
      setSelectedSecondChargedMoveAttacker(newSecondChargedMoveList);
      newSearchParams.delete(`attacker_cinematic_attack${slot}_2`);

      const newAttackerStatsList = attackerStats.map((stats, index) => {
        if (index === slot - 1) {
          return [50, 15, 15, 15];
        } return stats;
      });
      setAttackerStats(newAttackerStatsList);
      newSearchParams.delete(`attacker_stats${slot}`);

      const newBonusAttackerList = bonusAttacker.map((bonus, index) => {
        if (index === slot - 1) {
          return ["EXTREME", false, false, friendship];
        } return bonus;
      });
      setBonusAttacker(newBonusAttackerList);
      newSearchParams.delete(`attacker_bonuses${slot}`);

      PoGoAPI.updateSearchParams(newSearchParams);
      setTimeout(() => {
        setCleared(true);
      }, 100);
    }
    if (pokemon !== undefined) {
      const newAttackingPokemon = attackingPokemon.map((p, index) => {
        if (index === slot - 1) {
          return pokemon;
        } return p;
      });
      setAttackingPokemon(newAttackingPokemon);
    }
  };

  // Pokémon of a Pokebox, into the slots from `first` on. The picker starts again and reads them.
  const [pokeboxFills, setPokeboxFills] = useState<number>(0);
  const fillFromPokebox = (picks: SlotPokemon[], first: number) => {
    const fill = <T,>(values: T[], value: (pick: SlotPokemon) => T, empty: T) => fillSlots(values, picks, first, value, empty);
    const weather = bonusAttacker[0][0];
    const team = fill<any>(attackingPokemon, (pick) => pick.pokemon, null);
    setNumMembers(team.length);
    setAttackingPokemon(team);
    setSelectedQuickMoveAttacker(fill<any>(selectedQuickMoveAttacker, (pick) => pick.fastMove, null));
    setSelectedChargedMoveAttacker(fill<any>(selectedChargedMoveAttacker, (pick) => pick.chargedMove, null));
    setSelectedSecondChargedMoveAttacker(fill<any>(selectedSecondChargedMoveAttacker, (pick) => pick.secondChargedMove, null));
    setAttackerStats(fill<any[]>(attackerStats, (pick) => pick.stats, [50, 15, 15, 15]));
    setBonusAttacker(fill<any[]>(bonusAttacker, (pick) => [weather, pick.shadow, false, friendship], [weather, false, false, friendship]));
    setMegaLevel(fill<any>(megaLevel, (pick) => pick.megaLevel, 1));
    setSelectedPokemonSlot(first);
    setPokeboxFills(pokeboxFills + 1);

    PoGoAPI.updateSearchParams((params) => picks.forEach((pick, index) => {
      writeSlot(params, String(first + index), pick);
      params.set(`attacker_bonuses${first + index}`, [weather, pick.shadow, false, friendship].join(","));
      params.set(`attacker_mega_level${first + index}`, String(pick.megaLevel));
    }));
  };

  function allPokemonSelected() {
    for (let i = 0; i < numMembers; i++) {
      if (!attackingPokemon[i]) {
        return false;
      }
    }
    return true;
  }

  const handleDefenderSelect = (pokemon: any) => {
    if (pokemon !== undefined) {
      setDefendingPokemon(pokemon);
      setSelectedQuickMoveDefender(null);
      setSelectedChargedMoveDefender(null);
    }
  };

  const handleQuickMoveSelectAttacker = (moveId: string, move: any, slot: any) => {
    const normalizedMove = move ?? null;
    setSelectedQuickMoveAttacker((prev) => prev.map((m, index) => (index === slot - 1 ? normalizedMove : m)));

    const newSearchParams = new URLSearchParams(window.location.search);
    if (moveId && moveId !== "") {
      newSearchParams.set(`attacker_fast_attack${slot}`, moveId);
    } else {
      newSearchParams.delete(`attacker_fast_attack${slot}`);
    }
    PoGoAPI.updateSearchParams(newSearchParams, pathname);
  };

  const handleChargedMoveSelectAttacker = (moveId: string, move: any, slot: any, isSecond: boolean = false) => {
    const normalizedMove = move ?? null;
    const newSearchParams = new URLSearchParams(window.location.search);
    if (isSecond) {
      setSelectedSecondChargedMoveAttacker((prev) => prev.map((m, index) => (index === slot - 1 ? normalizedMove : m)));
      if (moveId && moveId !== "") {
        newSearchParams.set(`attacker_cinematic_attack${slot+"_2"}`, moveId);
      } else {
        newSearchParams.delete(`attacker_cinematic_attack${slot+"_2"}`);
      }
    } else {
      setSelectedChargedMoveAttacker((prev) => prev.map((m, index) => (index === slot - 1 ? normalizedMove : m)));
      if (moveId && moveId !== "") {
        newSearchParams.set(`attacker_cinematic_attack${slot}`, moveId);
      } else {
        newSearchParams.delete(`attacker_cinematic_attack${slot}`);
      }
    }
    PoGoAPI.updateSearchParams(newSearchParams, pathname);
  };

  const handleQuickMoveSelectDefender = (moveId: string, move: any) => {
    setSelectedQuickMoveDefender(move ?? null);

    const newSearchParams = new URLSearchParams(window.location.search);
    if (moveId && moveId !== "") {
      newSearchParams.set("defender_fast_attack", moveId);
    } else {
      newSearchParams.delete("defender_fast_attack");
    }
    PoGoAPI.updateSearchParams(newSearchParams, pathname);
  };

  const handleChargedMoveSelectDefender = (moveId: string, move: any) => {
    setSelectedChargedMoveDefender(move ?? null);

    const newSearchParams = new URLSearchParams(window.location.search);
    if (moveId && moveId !== "") {
      newSearchParams.set("defender_cinematic_attack", moveId);
    } else {
      newSearchParams.delete("defender_cinematic_attack");
    }
    PoGoAPI.updateSearchParams(newSearchParams, pathname);
  };

  const handleChangedStatsAttacker = (stats: any, slot: any) => {
    const newAttackerStats = attackerStats.map((s, index) => {
      if (index === slot - 1) {
        return stats;
      } return s;
    });
    setAttackerStats(newAttackerStats);

    setTimeout(() => {
      const newSearchParams = new URLSearchParams(window.location.search);
      newSearchParams.set(`attacker_stats${slot}`, stats.join(","));
      PoGoAPI.updateSearchParams(newSearchParams, pathname);
    }, 1);
  };

  const handleChangedMegaLevelAttacker = (level: number, slot: any) => {
    const newMegaLevel = megaLevel.map((m, index) => {
      if (index === slot - 1) {
        return level;
      } return m;
    });

    setMegaLevel(newMegaLevel);

    setTimeout(() => {
      const newSearchParams = new URLSearchParams(window.location.search);
      newSearchParams.set(`attacker_mega_level${slot}`, level.toString());
      PoGoAPI.updateSearchParams(newSearchParams, pathname);
    }, 1);
  }

  const handleChangedMegaLevelDefender = (megaLevel: number) => {
    return null;
  }

  const handleChangedStatsDefender = (stats: any) => {
    setDefenderStats(stats);

    setTimeout(() => {
      const newSearchParams = new URLSearchParams(window.location.search);
      newSearchParams.set("defender_stats", stats.join(","));
      PoGoAPI.updateSearchParams(newSearchParams, pathname);
    }, 1);
  };

  const handleBonusChangeAttacker = (bonus: any, slot: any) => {
    const newBonusAttacker = bonusAttacker.map((b, index) => {
      if (index === slot - 1) {
        return [b[0], bonus[1], bonus[2], bonus[3]];
      } return b;
    });
    setBonusAttacker(newBonusAttacker);
  };

  const handleBonusChangeDefender = (bonus: any) => {
    setBonusDefender([bonusDefender[0], bonus[1], bonus[2], bonus[3]]);
  };

  const handleBonusChange = (value: string) => {
    const newBonusAttacker = bonusAttacker.map((b, index) => {
      return [value, b[1], b[2], friendship];
    });
    setBonusAttacker(newBonusAttacker);

    const newSearchParams = new URLSearchParams(window.location.search);
    newSearchParams.set("weather", value);
    PoGoAPI.updateSearchParams(newSearchParams, pathname);
  }

  const handleSwitch = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setRaidMode(event.target.value);

    const newSearchParams = new URLSearchParams(window.location.search);
    newSearchParams.set("raid_mode", event.target.value);
    PoGoAPI.updateSearchParams(newSearchParams, pathname);
  }

  const handleAdvEffectChange = (value: string) => {
    setAdvEffect(value);

    const newSearchParams = new URLSearchParams(window.location.search);
    newSearchParams.set("adv_effect", value);
    PoGoAPI.updateSearchParams(newSearchParams, pathname);
  }

  const handleMegaBoostChange = (value: number) => {
    setMegaBoost(value);

    const newSearchParams = new URLSearchParams(window.location.search);
    newSearchParams.set("mega_boost", value.toString());
    PoGoAPI.updateSearchParams(newSearchParams, pathname);
  }

  const handleFriendshipChange = (value: number) => {
    setFriendship(value);
    const newSearchParams = new URLSearchParams(window.location.search);
    let weather = newSearchParams.get("weather") || "EXTREME";

    let newBonusAttacker = bonusAttacker.map((b, index) => {
      return [weather, b[1], b[2], value];
    });
    setBonusAttacker(newBonusAttacker);

    newSearchParams.set("friendship", value.toString());
    PoGoAPI.updateSearchParams(newSearchParams, pathname);
    
  }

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
    } else if (raidMode === "raid-mega-leg") {
      return "Mega Legendary";
    } else if (raidMode === "raid-t7-supermega") {
      return "Super Mega";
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

  const copyLinkToClipboard = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      alert("Link copied to clipboard!");
    }).catch((err) => {
      console.error("Failed to copy: ", err);
    });
  };

  const canOpenPlayerSimulation =
    raidMode !== "normal" &&
    Boolean(raidMode && defendingPokemon) &&
    attackingPokemon.every(Boolean) &&
    selectedQuickMoveAttacker.every(Boolean) &&
    selectedChargedMoveAttacker.every(Boolean);

  const openPlayerSimulation = () => {
    if (!canOpenPlayerSimulation) {
      alert("Please select all required raid fields before opening the real-time player!");
      return;
    }

    const playerParams = new URLSearchParams(window.location.search);
    router.push(`/player?${playerParams.toString()}`);
  };

  const handleBarChange = (bar: string, value: number) => {
    if (bar === "slot") {
      setSelectedPokemonSlot(value);
    }
  }

  function checkBreakpoints(event: React.MouseEvent<HTMLButtonElement>): void {
    if (defenderStats && attackingPokemon[selectedPokemonSlot - 1] && defendingPokemon && selectedQuickMoveAttacker[selectedPokemonSlot - 1] && selectedChargedMoveAttacker[selectedPokemonSlot - 1]) {
      const newUrl = `${window.location.origin}${window.location.pathname}/breakpoints?${searchParams.toString()}&slot=${selectedPokemonSlot}`;
      router.push(newUrl);
    } else {
      alert("Please select all required fields before checking breakpoints! (Attacker Pokémon, Defender Pokémon, Attacker's Fast Attack, Attacker's Charged Attack)");
    }
      
  }

  return (
    <div className="flex flex-col flex-row items-center justify-center space-y-4">
      <div className="flex flex-row items-center justify-center space-x-4">
        <Image unoptimized src="https://i.imgur.com/aIGLQP3.png" alt="Favicon" className="inline-block mr-2 favicon" width={32} height={32} />
        <a href="/pokemon-go-damage-calculator">
        <h1 className="mb-10 title">
        PokéChespin for Raids
        </h1>
        </a>
      <Image unoptimized src="https://i.imgur.com/aIGLQP3.png" alt="Favicon" className="inline-block mr-2 favicon" width={32} height={32} />
      </div>
      <p className="linktext">Made by <a className="link" href="https://github.com/CreatorBeastGD">CreatorBeastGD</a></p>
      
      <Announcement/>

      <Navbar/>
      
      <div className="flex responsive-test space-y-4 md:space-x-4 big-box">
        <Card className="md:w-1/2 w-full">
          <CardHeader>
            <CardTitle>Attacking Pokémon</CardTitle>
            <CardDescription>Set an attacking Pokémon</CardDescription>
            <CardDescription><span className="italic text-xs">(Pick one result from suggestions)</span></CardDescription>
            <CardDescription>Select the number of Pokémon in your team ({numMembers})</CardDescription>
            <Slider onValueChange={handleNumMembersChange} value={[numMembers]} min={1} max={6} step={1} className="w-[60%] mb-1" color={"bg-blue-500"} />
          
          </CardHeader>
          {(pokemonList && searchBarNames && allMoves) ? (
            <CardContent>
            <Tabs defaultValue={"member-"+(selectedPokemonSlot)+""} value={"member-"+(selectedPokemonSlot)+""} className="">
              <TabsList className="flex flex-row items-center space-x-4 w-full">
                {attackingPokemon.map((i: any, idx: any) => {
                  return <TabsTrigger
                    className={attackingPokemon[idx] ? (selectedChargedMoveAttacker[idx] && selectedQuickMoveAttacker[idx] ? "green text-white data-[state=active]:bg-green-500" : "bg-blue-500 text-white data-[state=active]:bg-blue-500") : "bg-red-500 text-white data-[state=active]:bg-red-500"} 
                    key={idx} value={`member-${idx + 1}`} onClick={() => handleBarChange("slot", idx + 1)}>{idx+1}</TabsTrigger>
                })}
              </TabsList>
            </Tabs>
            {Array.from({ length: numMembers }, (_, slotIndex) => (
              selectedPokemonSlot === slotIndex + 1 && (
                <SearchBarAttacker
                key={`${slotIndex + 1}-${pokeboxFills}`}
                onPokebox={fillFromPokebox}
                allEnglishText={allEnglishText}
                assets={imageLinks}
                allMoves={allMoves}
                searchBarNames={searchBarNames}
                pokemonList={pokemonList}
                onSelect={(pokemon) => handleAttackerSelect(pokemon, slotIndex + 1)}
                onQuickMoveSelect={handleQuickMoveSelectAttacker}
                onChargedMoveSelect={handleChargedMoveSelectAttacker}
                onSecondChargedMoveSelect={handleChargedMoveSelectAttacker}
                onChangedStats={handleChangedStatsAttacker}
                onChangedMegaLevel={handleChangedMegaLevelAttacker}
                onBonusChange={handleBonusChangeAttacker}
                slot={1}
                initialValues={
                  {
                    attacker: attackingPokemon[slotIndex],
                    quickMove: selectedQuickMoveAttacker[slotIndex],
                    chargedMove: selectedChargedMoveAttacker[slotIndex],
                    secondChargedMove: selectedSecondChargedMoveAttacker[slotIndex],
                    attackerStats: attackerStats[slotIndex],
                    bonusAttacker: bonusAttacker[slotIndex],
                    megalevel: megaLevel[slotIndex]
                  }
                }
                paramsLoaded={paramsLoaded}
                allTypes={types}
                memberSlot={slotIndex+1}
              /> 
              )
            ))}
          </CardContent>) : (
        <div className="flex flex-col items-center justify-center space-y-2 mt-4 mb-4">
          <Image unoptimized src="https://i.imgur.com/aIGLQP3.png" alt="Favicon" className="inline-block mr-2 favicon" width={32} height={32} />
          <p className=" text-lg">Loading...</p>
        </div>
      )}
        </Card>
        <Card className="md:w-1/2 w-full">
          <CardHeader>
            <CardTitle>Defending Pokémon</CardTitle>
            <CardDescription>Set a defending Pokémon</CardDescription>
            <CardDescription><span className="italic text-xs">(Pick one result from suggestions)</span></CardDescription>
          </CardHeader>
          {(pokemonList && searchBarNames && allMoves) ? (
            <CardContent>
            <SearchBarAttacker
              allEnglishText={allEnglishText}
              assets={imageLinks}
              allMoves={allMoves}
              searchBarNames={searchBarNames}
              pokemonList={pokemonList}
              onSelect={handleDefenderSelect}
              onQuickMoveSelect={handleQuickMoveSelectDefender}
              onChargedMoveSelect={handleChargedMoveSelectDefender}
              onSecondChargedMoveSelect={handleChargedMoveSelectDefender}
              onChangedStats={handleChangedStatsDefender}
              onChangedMegaLevel={handleChangedMegaLevelDefender}
              onBonusChange={handleBonusChangeDefender}
              raidMode={raidMode}
              slot={2}
              initialValues={
                {
                  attacker: defendingPokemon,
                  quickMove: selectedQuickMoveDefender,
                  chargedMove: selectedChargedMoveDefender,
                  attackerStats: defenderStats,
                  bonusAttacker: bonusDefender
                }
              }
              paramsLoaded={paramsLoaded}
              allTypes={types}
              
            /></CardContent>) : (
              <div className="flex flex-col items-center justify-center space-y-2 mt-4 mb-4">
                <Image unoptimized src="https://i.imgur.com/aIGLQP3.png" alt="Favicon" className="inline-block mr-2 favicon" width={32} height={32} />
                <p className=" text-lg">Loading...</p>
              </div>
            )}
        </Card>
        <Card className="md:w-1/2 w-full ">
            <CardHeader >
              <CardTitle>Results</CardTitle>
              <CardDescription>Assumming the following stats:</CardDescription>
              <CardDescription>Attacker: {PoGoAPI.getPokemonNamePB(attackingPokemon[selectedPokemonSlot-1]?.pokemonId, allEnglishText) !== "???" ? PoGoAPI.getPokemonNamePB(attackingPokemon[selectedPokemonSlot-1]?.pokemonId, allEnglishText)  + " (Level " + attackerStats[selectedPokemonSlot-1][0] + " " + attackerStats[selectedPokemonSlot-1][1] + "-" + attackerStats[selectedPokemonSlot-1][2] + "-" + attackerStats[selectedPokemonSlot-1][3] + ")" : "TBD"}</CardDescription>
              <CardDescription>Defender: {raidMode === "normal" ? "" : raidSurname(raidMode) + " Raid Boss"} {PoGoAPI.getPokemonNamePB(defendingPokemon?.pokemonId, allEnglishText) !== "???" ? (PoGoAPI.getPokemonNamePB(defendingPokemon?.pokemonId, allEnglishText) + (raidMode === "normal" ? (" (Level " + defenderStats[0] + " " + defenderStats[1] + "-" + defenderStats[2] + "-" + defenderStats[3] + ")") : "")): "TBD"}</CardDescription>
            </CardHeader>
            <CardContent>
            <p className="italic  text-sm">Weather: </p>
            <select onChange={(e) => handleBonusChange(e.target.value)} value={bonusAttacker[0][0]} className="mt-2 mb-4 bg-white dark:bg-gray-800 dark:border-gray-700 border border-gray-200 p-2 rounded-lg">
              <option value="EXTREME">Extreme</option>
              <option value="SUNNY">Sunny</option>
              <option value="WINDY">Windy</option>
              <option value="RAINY">Rainy</option>
              <option value="FOG">Fog</option>
              <option value="PARTLY_CLOUDY">Partly Cloudy</option>
              <option value="CLOUDY">Cloudy</option>
              <option value="SNOW">Snow</option>
            </select>
            
            <p className="italic  text-sm">Raid difficulty: </p>
              <select onChange={handleSwitch} value={raidMode} className="mt-2 mb-4 bg-white dark:bg-gray-800 dark:border-gray-700 border border-gray-200 p-2 rounded-lg">
                <option key="normal" value="normal">Default (Gym Battle)</option>
                <option key={"raid-t1"} value={"raid-t1"}>Tier-1 Raid (600HP) </option>
                <option key={"raid-t3"} value={"raid-t3"}>Tier-3 Raid (3600HP) </option>
                <option key={"raid-t4"} value={"raid-t4"}>Tier-4 Raid (9000HP) </option>
                <option key={"raid-t5"} value={"raid-t5"}>Tier-5 Raid (15000HP) </option>
                <option key={"raid-mega"} value={"raid-mega"}>Mega Raid (9000HP) </option>
                <option key={"raid-mega-leg"} value={"raid-mega-leg"}>Mega Legendary Raid (22500HP) </option>
                <option key={"raid-t7-supermega"} value={"raid-t7-supermega"}>Super Mega Raid (25000HP) </option>
                <option key={"raid-elite"} value={"raid-elite"}>Elite Raid (20000HP) </option>
                <option key={"raid-primal"} value={"raid-primal"}>Primal Raid (22500HP) </option>
                <option key={"raid-t1-shadow"} value={"raid-t1-shadow"}>Tier-1 Shadow Raid (600HP) </option>
                <option key={"raid-t3-shadow"} value={"raid-t3-shadow"}>Tier-3 Shadow Raid (4000HP) </option>
                <option key={"raid-t5-shadow"} value={"raid-t5-shadow"}>Tier-5 Shadow Raid (15000HP) </option>
              </select>

            <p className="italic  text-sm">Adventure Effect: </p>
            <select onChange={(e) => handleAdvEffectChange(e.target.value)} value={advEffect} className="mt-2 mb-4 bg-white dark:bg-gray-800 dark:border-gray-700 border border-gray-200 p-2 rounded-lg">
              <option value={"none"}>No Adventure Effect</option>
              <option value={"blade"}>Behemoth Blade (++ATK)</option>
              <option value={"bash"}>Behemoth Bash (++DEF)</option>
              <option value={"dynamic"}>Dynamic Punch+ (x1.15 ATK vs Megas)</option>
            </select>

            <p className="italic  text-sm">Mega Boost level on Calculations: </p>
            <select onChange={(e) => handleMegaBoostChange(parseFloat(e.target.value))} value={megaBoost} className="mt-2 mb-4 bg-white dark:bg-gray-800 dark:border-gray-700 border border-gray-200 p-2 rounded-lg">
              <option value={"1"}>No Mega Boost</option>
              <option value={"1.1"}>Non-Same Type Boost (x1.1)</option>
              <option value={"1.3"}>Same Type Boost (x1.3)</option>
            </select>

              <p className="italic  text-sm">Friendship level ({friendship})</p>
              <Slider onValueChange={(value) => handleFriendshipChange(value[0])} value={[friendship]} max={5} step={1} min={0} className="w-full mb-1" color="bg-blue-700"/>
            

              <div className="flex flex-row items-center justify-center space-x-4 mt-4 mb-4 w-full">
              <button onClick={copyLinkToClipboard} className="w-full py-2 text-white bg-primary rounded-lg space-y-4 mb-4">
                Copy setup link
              </button>
              <a href={onThisSite("https://pokemongo-damage-calculator.vercel.app")} className="w-full py-2 text-center text-white bg-primary rounded-lg space-y-4 mb-4">
                Clean this setup
              </a>
              <button onClick={checkBreakpoints} className="w-full py-2 text-white bg-primary rounded-lg space-y-4 mb-4">
                Breakpoint Check
              </button>
              </div>

              <CardDescription> Damage dealt per Fast Attack</CardDescription>
              <CalculateButton 
                allEnglishText={allEnglishText}
                attacker={attackingPokemon[selectedPokemonSlot-1]} 
                defender={defendingPokemon} 
                move={selectedQuickMoveAttacker[selectedPokemonSlot-1]} 
                attackerStats={attackerStats[selectedPokemonSlot-1]}
                defenderStats={defenderStats}
                bonusAttacker={bonusAttacker[selectedPokemonSlot-1]}
                bonusDefender={bonusDefender}
                raidMode={raidMode}
                additionalBonus={megaBoost}
                bladeBoost={advEffect === "blade"}
                dynamicBoost={advEffect === "dynamic"}
                simplifyCalculationText={simpleMode}
                />
            </CardContent>
            <CardContent>
              <CardDescription> Damage dealt per Charged Attack</CardDescription>
              <CalculateButton 
                allEnglishText={allEnglishText}
                attacker={attackingPokemon[selectedPokemonSlot-1]} 
                defender={defendingPokemon} 
                move={selectedChargedMoveAttacker[selectedPokemonSlot-1]}
                attackerStats={attackerStats[selectedPokemonSlot-1]}
                defenderStats={defenderStats}
                bonusAttacker={bonusAttacker[selectedPokemonSlot-1]}
                bonusDefender={bonusDefender}
                raidMode={raidMode}
                additionalBonus={megaBoost}
                bladeBoost={advEffect === "blade"}
                dynamicBoost={advEffect === "dynamic"}
                simplifyCalculationText={simpleMode}
              />
            </CardContent>
            {selectedSecondChargedMoveAttacker[selectedPokemonSlot-1] != null && (
              <CardContent>
              <CardDescription> Damage dealt per Second Charged Attack</CardDescription>
              <CalculateButton 
                allEnglishText={allEnglishText}
                attacker={attackingPokemon[selectedPokemonSlot-1]} 
                defender={defendingPokemon} 
                move={selectedSecondChargedMoveAttacker[selectedPokemonSlot-1]}
                attackerStats={attackerStats[selectedPokemonSlot-1]}
                defenderStats={defenderStats}
                bonusAttacker={bonusAttacker[selectedPokemonSlot-1]}
                bonusDefender={bonusDefender}
                raidMode={raidMode}
                additionalBonus={megaBoost}
                bladeBoost={advEffect === "blade"}
                dynamicBoost={advEffect === "dynamic"}
                simplifyCalculationText={simpleMode}
              />
            </CardContent>
            )}
            <CardContent>
              <CardDescription> Damage received from Fast Attack</CardDescription>
              <CalculateButtonMaxBoss
                allEnglishText={allEnglishText}
                attacker={defendingPokemon} 
                defender={attackingPokemon[selectedPokemonSlot-1]} 
                move={selectedQuickMoveDefender}
                attackerStats={defenderStats}
                defenderStats={attackerStats[selectedPokemonSlot-1]}
                bonusAttacker={[bonusAttacker[0][0], bonusDefender[1], bonusDefender[2], bonusDefender[3]]}
                bonusDefender={bonusAttacker[selectedPokemonSlot-1]}
                raidMode={raidMode} 
                isLarge={true}
                bashBoost={advEffect === "bash"}/>
            </CardContent>
            <CardContent>
              <CardDescription> Damage received from Charged Attack</CardDescription>
              <CalculateButtonMaxBoss
                allEnglishText={allEnglishText}
                attacker={defendingPokemon} 
                defender={attackingPokemon[selectedPokemonSlot-1]} 
                move={selectedChargedMoveDefender}
                attackerStats={defenderStats}
                defenderStats={attackerStats[selectedPokemonSlot-1]}
                bonusAttacker={[bonusAttacker[0][0], bonusDefender[1], bonusDefender[2], bonusDefender[3]]}
                bonusDefender={bonusAttacker[selectedPokemonSlot-1]}
                raidMode={raidMode} 
                isLarge={true}
                bashBoost={advEffect === "bash"}/>
            </CardContent>
            <CardContent>
              <CardDescription> Time to defeat using fast and charged attacks</CardDescription>
              <CalculateButtonSimulate 
                allEnglishText={allEnglishText}
                attacker={attackingPokemon[selectedPokemonSlot-1]} 
                defender={defendingPokemon} 
                quickMove={selectedQuickMoveAttacker[selectedPokemonSlot-1]} 
                chargedMove={selectedChargedMoveAttacker[selectedPokemonSlot-1]}
                attackerStats={attackerStats[selectedPokemonSlot-1]}
                defenderStats={defenderStats}
                raidMode={raidMode}
                bonusAttacker={bonusAttacker[selectedPokemonSlot-1]}
                bonusDefender={bonusDefender}
                bladeBoost={advEffect === "blade"}
                dynamicBoost={advEffect === "dynamic"}
                />
            </CardContent>
            <CardContent>
              <EngineSwitch />
            </CardContent>
            <CardContent>
              <CardDescription> Advanced simulation (random)</CardDescription>
              <CalculateButtonSimulateAdvanced 
                allEnglishText={allEnglishText}
                attacker={attackingPokemon} 
                defender={defendingPokemon} 
                quickMove={selectedQuickMoveAttacker} 
                chargedMove={selectedChargedMoveAttacker}
                quickMoveDefender={selectedQuickMoveDefender}
                chargedMoveDefender={selectedChargedMoveDefender}
                attackerStats={attackerStats}
                defenderStats={defenderStats}
                raidMode={raidMode}
                bonusAttacker={bonusAttacker}
                bonusDefender={bonusDefender}
                boost={advEffect}
                allTypes={types}
                />
            </CardContent>

            <CardContent>
              <CardDescription>Solo Multi-simulator (Advanced strats.)</CardDescription>
              <CalculateButtonMultiSimulateAdvanced 
                allEnglishText={allEnglishText}
                attacker={attackingPokemon} 
                defender={defendingPokemon} 
                quickMove={selectedQuickMoveAttacker} 
                chargedMove={selectedChargedMoveAttacker}
                secondChargedMove={selectedSecondChargedMoveAttacker}
                quickMoveDefender={selectedQuickMoveDefender}
                chargedMoveDefender={selectedChargedMoveDefender}
                attackerStats={attackerStats}
                defenderStats={defenderStats}
                raidMode={raidMode}
                bonusAttacker={bonusAttacker}
                bonusDefender={bonusDefender}
                boost={advEffect}
                allTypes={types}
                />
            </CardContent>
            
            <CardContent>
              <CardDescription> Play Raid simulation (one player only)</CardDescription>
              <CalculateButtonSimulateTurnBased
                  allEnglishText={allEnglishText}
                  attacker={attackingPokemon} 
                  defender={defendingPokemon}
                  quickMove={selectedQuickMoveAttacker}
                  chargedMove={selectedChargedMoveAttacker}
                  secondChargedMove={selectedSecondChargedMoveAttacker}
                  defenderQuickMove={selectedQuickMoveDefender}
                  defenderChargedMove={selectedChargedMoveDefender}
                  attackerStats={attackerStats}
                  defenderStats={defenderStats}
                  bonusAttacker={bonusAttacker}
                  bonusDefender={bonusDefender}
                  raidMode={raidMode}
                  weather={bonusAttacker[0][0]}
                  types={types}
                  allMoves={allMoves}
                  advenEffect={advEffect}
              />
            </CardContent>

            <CardContent>
              <CardDescription>Realtime Solo Raid Player</CardDescription>
              <button
                type="button"
                onClick={openPlayerSimulation}
                className="w-full rounded-md bg-primary px-4 py-2 text-base font-medium text-primary-foreground shadow-xl"
              >
                Open Player
              </button>
            </CardContent>
        </Card>
      </div>
      
      <p className="bottomtext">Version {PoGoAPI.getVersion()}</p>
      <Avatar className="mb-4">
        <AvatarImage src="https://github.com/CreatorBeastGD.png" alt="CreatorBeastGD" />
        <AvatarFallback>CB</AvatarFallback>
      </Avatar>
      <p className="mb-4 bottomtext">Any issues? open a new issue or create a pull request on the <a className="link" href="https://github.com/CreatorBeastGD/pokemongo_damage_calculator/issues">repository</a> to help this project!</p>
      <h1 className="textslate">Pokémon GO Damage Calculator | PokéChespin</h1>
      
      <CookieBanner />
    </div>
    
  );
}