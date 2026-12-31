"use client"

import CookieBanner from "@/components/cookie-banner";
import { useParams, useRouter } from "next/navigation";
import { PoGoAPI } from "../../../../lib/PoGoAPI";
import { Dispatch, SetStateAction, useEffect, useRef, useState } from "react";
import Image from 'next/image';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { Calculator } from "../../../../lib/calculations";
import { Progress } from "@/components/ui/progress";
import { parse } from "path";
import Navbar from "@/components/navbar";
import TypeBadge from "@/components/TypeBadge";
import { Slider } from "@/components/ui/slider";
import { IS_POKEBATTLER_SITE } from "../../../../lib/site";
import { MaxRankingBeside } from "@/components/max-rankings-beside";
import { usePieceView } from "@/components/use-engine";



export default function rankingsPage() {

    const [pokemonList, setAllPokemonPB] = useState<any>(null);
    const [searchBarNames, setSearchBarNames] = useState<any>(null);
    const [allMoves, setAllMoves] = useState<any>(null);
    const [imageLinks, setImageLinks] = useState<any>(null);
    const [allEnglishText, setAllEnglishText] = useState<any>(null);
    const [allDataLoaded, setAllDataLoaded] = useState<boolean>(false);
    const [paramsLoaded, setParamsLoaded] = useState<boolean>(false);
    const [pokemonInfo, setPokemonInfo] = useState<any>(null);
    const [everythingLoaded, setEverythingLoaded] = useState<boolean>(false);
    const [targetedMove, setTargetedMove] = useState<any>(null);
    const [largeMove , setLargeMove] = useState<any>(null);
    const [raidMode, setRaidMode] = useState<string>("raid-t1-dmax");
    const [weather, setWeather] = useState<string>("EXTREME");
    const [dmaxPokemon, setDmaxPokemon] = useState<any>(null);
    const [types, setTypes] = useState<any>(null);
    const [prioritiseFast, setPrioritiseFast] = useState<boolean>(false);
    const [rankingDisplay, setRankingDisplay] = useState<string>("HP_PERCENT");
    const [sortByEPT, setSortByEPT] = useState<boolean>(false);

    const [pokebox, setPokebox] = useState<any>(null);

    const [bestAttackers, setBestAttackers] = useState<any>(null);
    const [bestAttackerReference, setBestAttackerReference] = useState<any>(null);
    const [bestDefenders, setBestDefenders] = useState<any>(null);
    const [generalBestDefenders, setGeneralBestDefenders] = useState<any>(null);

    const [showBestAttackers, setShowBestAttackers] = useState<boolean>(false);
    const [showBestDefenders, setShowBestDefenders] = useState<boolean>(false);
    const [showGeneralBestDefenders, setShowGeneralBestDefenders] = useState<boolean>(false);

    const [generalMode, setGeneralMode] = useState<boolean>(false);

    const [zamaExtraShield, setZamaExtraShield] = useState<boolean>(false);
    
    const [dCannon, setDCannon] = useState<boolean>(false);

    const [extraHP, setExtraHP] = useState<number>(0);

    const [playersInTeam, setPlayersInTeam] = useState<number>(1);

    const [level, setLevel] = useState<string>("40");


    const [customBossAtkMult, setCustomBossAtkMult] = useState<number>(1);
    const [customBossCPM, setCustomBossCPM] = useState<number>(1);
    const [customBossHP, setCustomBossHP] = useState<number>(10000);
    const [customEGM, setCustomEGM] = useState<number>(4);

    const [pokeboxReadyAndShowing, setPokeboxReadyAndShowing] = useState<boolean>(false);

    const router = useRouter();
    const sp = useParams();
    const withServer = usePieceView("maxRankings") !== "off";
    const ownTimes = useRef<Record<string, number>>({});
    /** Remembers how long one list of this site took. */
    const timed = <T,>(list: string, calculate: () => T): T => {
        const started = performance.now();
        const result = calculate();
        ownTimes.current[list] = performance.now() - started;
        return result;
    };

    async function postRankingEntry(pokemonId: string) {
        if (IS_POKEBATTLER_SITE) return; // no visitor statistics
        try {
            const res = await fetch(`/api/ranking/${pokemonId}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    pokemon: pokemonId,
                    // Add other ranking data as needed
                })
            });
            if (!res.ok) {
                console.error("Failed to post ranking entry:", res.status, res.statusText);
                return;
            }
            const data = await res.json();
            console.log("Ranking entry posted successfully:", data);
        } catch (err) {
            console.error("Error posting ranking entry:", err);
        }
    }
    

    useEffect(() => {
        const fetchAllPokemonPB = async () => {
          const pokemonlist = await PoGoAPI.getAllPokemonPB();
          setAllPokemonPB(pokemonlist);
          //console.log("Fetched all Pokémon from PokeBattler API");
    
          const names = await PoGoAPI.getAllPokemonNames();
          setSearchBarNames(names);
          //console.log("Fetched all Pokémon names from API");
    
          const moves = await PoGoAPI.getAllMovesPB();
          setAllMoves(moves);
          //console.log("Fetched all moves from PokeBattler API");

          PoGoAPI.customMoveFixer(pokemonlist, moves);
    
          const images = await PoGoAPI.getAllPokemonImagesPB();
          setImageLinks(images);
          //console.log(images);
          //console.log("Fetched all images from PokeBattler API");
    
          const text = await PoGoAPI.getAllEnglishNamesPB();
          setAllEnglishText(text);
          //console.log(text);
          //console.log("Fetched all English text from PokeBattler API");
          const dmax = await PoGoAPI.getAvailableMaxPokemonPB();
          setDmaxPokemon(dmax);

          const types = await PoGoAPI.getTypes();
          setTypes(types);

          const pokeboxID = localStorage.getItem("pokeboxId");
          // Only for those who rank their own Pokémon: nobody else waits for it.
          if (pokeboxID && localStorage.getItem("usePokeboxOnRankings") === "true") {
            const pokeboxPokemon = await PoGoAPI.getAllPokemonFromPokeboxPB(pokeboxID);
            const convertedPokeboxData = PoGoAPI.convertPokeboxData(pokeboxPokemon);
            // No answer or an empty Pokebox: the full list, never an empty one.
            if (convertedPokeboxData.length > 0) setPokebox(convertedPokeboxData);
          }
          
          setAllDataLoaded(true);

          // Avoid posting when the page is reloaded and only once per session
            if (typeof window !== "undefined") {
                const entries = performance.getEntriesByType("navigation");
                const isReload = (
                    (entries && entries[0] && (entries[0] as any).type === "reload") ||
                    ((performance as any).navigation && (performance as any).navigation.type === 1)
                );

                const pokemonId = sp.pokemonId as string;
                const sessionKey = `rankingPosted:${pokemonId}`;

                const pokemon = PoGoAPI.getPokemonPBByID(pokemonId, pokemonlist)[0];

                if (!isReload && pokemonId && !sessionStorage.getItem(sessionKey) && pokemon) {
                    postRankingEntry(pokemonId);
                    sessionStorage.setItem(sessionKey, "1");
                }
            }

        };
        fetchAllPokemonPB();
    }, []);
    
    useEffect(() => {
        
        const urlSP = new URLSearchParams(window.location.search);
        let load = false;
        if (allDataLoaded) {
            const pokemonId = sp.pokemonId;
            if (pokemonId && typeof pokemonId === 'string') {

                const pokemon = PoGoAPI.getPokemonPBByID(pokemonId, pokemonList)[0];
                setPokemonInfo(pokemon);
                
                let defenderChargedAttack = urlSP.get("defender_cinematic_attack");
                //console.log("Defender Charged Attack from URL:", defenderChargedAttack);

                if (defenderChargedAttack === "undefined") {
                    urlSP.delete("defender_cinematic_attack");
                    defenderChargedAttack = null;
                }
                
                if (defenderChargedAttack !== null ) {
                    setTargetedMove(PoGoAPI.getMovePBByID(defenderChargedAttack, allMoves));
                } else {
                    defenderChargedAttack = null;
                } 

                let defenderFastAttack = urlSP.get("defender_fast_attack");

                if (defenderFastAttack === "undefined") {
                    urlSP.delete("defender_fast_attack");
                    defenderFastAttack = null;
                }
                
                if (defenderFastAttack !== null ) {
                    setLargeMove(PoGoAPI.getMovePBByID(defenderFastAttack, allMoves));
                } else {
                    defenderFastAttack = null;
                }

                const prioritiseFastAtt = urlSP.get("prioritise_fast_attack") ? urlSP.get("prioritise_fast_attack") === "true" : false;
                if (prioritiseFastAtt) {
                    setPrioritiseFast(prioritiseFastAtt);
                }

                const zamaExtraShieldAtt = urlSP.get("zamazenta_extra_shield") ? urlSP.get("zamazenta_extra_shield") === "true" : false;
                if (zamaExtraShieldAtt) {
                    setZamaExtraShield(zamaExtraShieldAtt);
                }

                const extraHPAtt = urlSP.get("extra_shields") ? parseInt(urlSP.get("extra_shields") ?? "0") : 0;
                setExtraHP(extraHPAtt);

                const rankingDisplay = urlSP.get("ranking_display") ? urlSP.get("ranking_display") : "HP_PERCENT";
                if (rankingDisplay) {
                    setRankingDisplay(rankingDisplay);
                }

                const weatherBoost = urlSP.get("weather") ?? "EXTREME";
                if (weather) {
                    setWeather(weatherBoost);
                }

                const cLevel = urlSP.get("level") ? urlSP.get("level") : "40";
                if (cLevel) {
                    setLevel(cLevel);
                }

                const general = urlSP.get("general") ? urlSP.get("general") === "true" : false;
                if (general) {
                    setShowGeneralBestDefenders(general);
                }

                const dcannonboost = urlSP.get("dynamax_cannon") ? urlSP.get("dynamax_cannon") === "true" : false;
                if (dcannonboost) {
                    setDCannon(dcannonboost);
                }

                const raidMode = urlSP.get("raid_mode") ? urlSP.get("raid_mode") : Calculator.FixedBosses[pokemonId as string] ?? "raid-t1-dmax";

                    const customAtkMult = urlSP.get("custom_atk_mult") ? parseFloat(urlSP.get("custom_atk_mult") ?? "1") : 1;
                    const customCPM = urlSP.get("custom_cpm") ? parseFloat(urlSP.get("custom_cpm") ?? "1") : 1;
                    const customHP = urlSP.get("custom_hp") ? parseInt(urlSP.get("custom_hp") ?? "10000") : 10000;
                    const customEGM = urlSP.get("custom_energy_gain_mult") ? parseInt(urlSP.get("custom_energy_gain_mult") ?? "4") : 4;
                    setCustomBossAtkMult(customAtkMult);
                    setCustomBossCPM(customCPM);
                    setCustomBossHP(customHP);
                    setCustomEGM(customEGM);

                const playersAmount = urlSP.get("players_in_team") ? parseInt(urlSP.get("players_in_team") ?? "1") : 1;
                setPlayersInTeam(playersAmount);

                const orderByBulk = urlSP.get("order_by_bulk") ? urlSP.get("order_by_bulk") === "true" : true;
                setSortByEPT(!orderByBulk);

                if (raidMode && defenderFastAttack && defenderChargedAttack) {
                    setRaidMode(raidMode);
                    const bestAttackers = timed("attackers", () => PoGoAPI.GetBestAttackersDynamax(pokemon, pokemonList, dmaxPokemon, raidMode, allMoves, types, weatherBoost, false, parseFloat(urlSP.get("custom_cpm") ?? "1"), false, parseInt(urlSP.get("custom_hp") ?? "10000"), parseInt(urlSP.get("custom_energy_gain_mult") ?? "4"), parseInt(urlSP.get("level") ?? "40"), pokebox));
                    setBestAttackers(bestAttackers);
                    const bestDefenders = timed("chosen", () => PoGoAPI.getBestDefendersDynamax(pokemon, pokemonList, dmaxPokemon, raidMode, allMoves, types, defenderFastAttack, defenderChargedAttack, weatherBoost, parseFloat(urlSP.get("custom_cpm") ?? "1"), parseFloat(urlSP.get("custom_atk_mult") ?? "1"), parseInt(urlSP.get("custom_hp") ?? "10000"), parseInt(urlSP.get("custom_energy_gain_mult") ?? "4"), parseInt(urlSP.get("level") ?? "40"), pokebox));
                    setBestDefenders(bestDefenders);
                    const bestGeneralDefenders = timed("general", () => PoGoAPI.getGeneralBestDefendersDynamax(pokemon, pokemonList, dmaxPokemon, raidMode, allMoves, types, weatherBoost, parseFloat(urlSP.get("custom_atk_mult") ?? "1"), parseFloat(urlSP.get("custom_cpm") ?? "1"), parseInt(urlSP.get("custom_hp") ?? "10000"), parseInt(urlSP.get("custom_energy_gain_mult") ?? "4"), parseInt(urlSP.get("level") ?? "40"), pokebox));
                    setGeneralBestDefenders(bestGeneralDefenders);
                    urlSP.delete("member");
                    urlSP.delete("slot");
                    PoGoAPI.updateSearchParams(urlSP);
                    const showingBox: boolean = localStorage.getItem("pokeboxId") !== "null" && localStorage.getItem("pokeboxId") !== "undefined" && pokebox !== null && (localStorage.getItem("usePokeboxOnRankings") === "true");
                    setPokeboxReadyAndShowing(showingBox);

                    PoGoAPI.updateSearchParams(urlSP);

                    load=true;
                } else if (raidMode && (!defenderFastAttack || !defenderChargedAttack)) {
                    setRaidMode(raidMode);
                    const bestAttackers = timed("attackers", () => PoGoAPI.GetBestAttackersDynamax(pokemon, pokemonList, dmaxPokemon, raidMode, allMoves, types, weatherBoost, false, parseFloat(urlSP.get("custom_cpm") ?? "1"), false, parseInt(urlSP.get("custom_hp") ?? "10000"), parseInt(urlSP.get("custom_energy_gain_mult") ?? "4"), parseInt(urlSP.get("level") ?? "40"), pokebox));
                    setBestAttackers(bestAttackers);
                    const bestGeneralDefenders = timed("general", () => PoGoAPI.getGeneralBestDefendersDynamax(pokemon, pokemonList, dmaxPokemon, raidMode, allMoves, types, weatherBoost, parseFloat(urlSP.get("custom_atk_mult") ?? "1"), parseFloat(urlSP.get("custom_cpm") ?? "1"), parseInt(urlSP.get("custom_hp") ?? "10000"), parseInt(urlSP.get("custom_energy_gain_mult") ?? "4"), parseInt(urlSP.get("level") ?? "40"), pokebox));
                    setGeneralBestDefenders(bestGeneralDefenders);
                    setGeneralMode(true);
                    setShowGeneralBestDefenders(true);
                    urlSP.delete("member");
                    urlSP.delete("slot");
                    PoGoAPI.updateSearchParams(urlSP);
                    const showingBox: boolean = localStorage.getItem("pokeboxId") !== "null" && localStorage.getItem("pokeboxId") !== "undefined" && pokebox !== null && (localStorage.getItem("usePokeboxOnRankings") === "true");
                    setPokeboxReadyAndShowing(showingBox);
                    
                    PoGoAPI.updateSearchParams(urlSP);
                    
                    load=true;
                } else {
                    const newUrl = `${window.location.origin}/dynamax?defender=${pokemonId}`;
                    router.push(newUrl);
                }
            }
            if (load) {
                setEverythingLoaded(true);
            }
        }
    }, [allDataLoaded, level]);

    useEffect(() => {
        if (pokemonInfo && allEnglishText) {
            document.title = `${PoGoAPI.getPokemonNamePB(pokemonInfo?.pokemonId, allEnglishText)} (${getStars(raidMode)} Max Battle) | PokéChespin Max Rankings`;
        }
    }, [pokemonInfo, allEnglishText]);

    const getStars = (raidMode: string) => {
        return raidMode === "normal" ? 5 : (raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") ? "Custom" : (parseInt(raidMode.split("-")[1][1]) + " Stars");
    }

    const copyLinkToClipboard = () => {
        const urlSP = new URLSearchParams();
        if (!generalMode) {
            
            urlSP.set("defender_fast_attack", largeMove?.moveId);
            urlSP.set("defender_cinematic_attack", targetedMove?.moveId);
        }
        urlSP.set("raid_mode", raidMode);
        urlSP.set("defender", pokemonInfo?.pokemonId);
        urlSP.set("weather", weather);
        urlSP.set("general", showGeneralBestDefenders.toString());
        urlSP.set("prioritise_fast_attack", prioritiseFast.toString());
        urlSP.set("ranking_display", rankingDisplay);
        urlSP.set("zamazenta_extra_shield", zamaExtraShield.toString());
        urlSP.set("players_in_team", playersInTeam.toString());
        urlSP.set("custom_atk_mult", customBossAtkMult.toString());
        urlSP.set("custom_cpm", customBossCPM.toString());
        urlSP.set("custom_hp", customBossHP.toString());
        urlSP.set("extra_shields", extraHP.toString());
        urlSP.set("dynamax_cannon", dCannon.toString());
        urlSP.set("order_by_bulk", sortByEPT.toString());
        const url = window.location.href.split("?")[0] + "?" + urlSP.toString();
        navigator.clipboard.writeText(url).then(() => {
          alert("Link copied to clipboard!");
        }).catch((err) => {
          console.error("Failed to copy: ", err);
        });
      };

    const toggleShowAllAttackers = () => {
        setShowBestAttackers(!showBestAttackers);
    }

    const toggleShowAllDefenders = () => {
        setShowBestDefenders(!showBestDefenders);
    }

    const toggleGeneralDefenders = () => {
        setShowGeneralBestDefenders(!showGeneralBestDefenders);
        const newSearchParams = new URLSearchParams(window.location.search);
        newSearchParams.set("general", showGeneralBestDefenders ? "false" : "true");
        const pathname = window.location.pathname;
        PoGoAPI.updateSearchParams(newSearchParams, pathname);
    }

    const toggleSortByEPT = () => {
        setSortByEPT(!sortByEPT);
        
        const newSearchParams = new URLSearchParams(window.location.search);
        newSearchParams.set("order_by_bulk", sortByEPT ? "true" : "false");
        const pathname = window.location.pathname;
        PoGoAPI.updateSearchParams(newSearchParams, pathname);
    }

    const TankScorePenalization = (defender: any): number => {
        return ((playersInTeam * 2) / (((playersInTeam * 2) - 2) + (1000 / defender.fastMove.durationMs)));
    }
    
    
    const getHPPercent = (tankScore: number, baseStamina: number, pokemonId: string) => {
        return (tankScore / (Calculator.getEffectiveStamina(baseStamina, 15, parseInt(level)) + (pokemonId === "ZAMAZENTA_CROWNED_SHIELD_FORM" && zamaExtraShield ? 60 : 0) + extraHP + (dCannon ? (pokemonId !== "ZAMAZENTA_CROWNED_SHIELD_FORM" && pokemonId !== "ZACIAN_CROWNED_SWORD_FORM") ? 60 : 0 : 0))) * 100;
    }

    const getAverageTankScore = (hpdmg: number, hpper: number) => {
        return (hpdmg + hpper) / 2;
    }

    const getEPT = (defender: any): number => {
        return defender.chargedMove.cycleTotalMEWithMushroom / (defender.chargedMove.cycleDuration / 1000);
    }

    const serverRanking = {
        input: { pokemonId: pokemonInfo?.pokemonId, raidMode, weather, level: parseFloat(level), dynamaxCannon: dCannon, pokebox: pokeboxReadyAndShowing },
        nameOf: (id: string) => PoGoAPI.getPokemonNamePB(id, allEnglishText),
        imageOf: (id: string) => PoGoAPI.getPokemonImageByID(id, imageLinks, false),
        moveNameOf: (id: string) => PoGoAPI.formatMoveName(id),
    };

    const defenderList = showGeneralBestDefenders ? generalBestDefenders : generalMode ? generalBestDefenders : bestDefenders;

    defenderList?.sort((a: any, b: any) => {
        if (sortByEPT) {
            const eptDifference = getEPT(a) - getEPT(b);
            return -eptDifference;
        }

        if (prioritiseFast) {
            if (rankingDisplay === "HP_DMG") {
                return TankScorePenalization(a) * a.tankScore - TankScorePenalization(b) * b.tankScore;
            } else if (rankingDisplay === "HP_PERCENT") {
                return (TankScorePenalization(a) * getHPPercent(a.tankScore, a.pokemon.stats.baseStamina, a.pokemon.pokemonId) - TankScorePenalization(b) * getHPPercent(b.tankScore, b.pokemon.stats.baseStamina, b.pokemon.pokemonId));
            } else if (rankingDisplay === "AVG") {
                return TankScorePenalization(a) * getAverageTankScore(a.tankScore, getHPPercent(a.tankScore, a.pokemon.stats.baseStamina, a.pokemon.pokemonId)) - TankScorePenalization(b) * getAverageTankScore(b.tankScore, getHPPercent(b.tankScore, b.pokemon.stats.baseStamina, b.pokemon.pokemonId));
            }
            if (TankScorePenalization(a) * a.tankScore > TankScorePenalization(b) * b.tankScore) return 1;
            if (TankScorePenalization(a) * a.tankScore < TankScorePenalization(b) * b.tankScore) return -1;
            return 0;
        } else {
            if (rankingDisplay === "HP_DMG") {
                return a.tankScore - b.tankScore;
            } else if (rankingDisplay === "HP_PERCENT") {
                return (getHPPercent(a.tankScore, a.pokemon.stats.baseStamina, a.pokemon.pokemonId) - getHPPercent(b.tankScore, b.pokemon.stats.baseStamina, b.pokemon.pokemonId));
            } else if (rankingDisplay === "AVG") {
                return getAverageTankScore(a.tankScore, getHPPercent(a.tankScore, a.pokemon.stats.baseStamina, a.pokemon.pokemonId)) - getAverageTankScore(b.tankScore, getHPPercent(b.tankScore, b.pokemon.stats.baseStamina, b.pokemon.pokemonId));
            }
            return 0;
        }
    });



    useEffect(() => {
        if (pokemonInfo && allDataLoaded) {
            let bestAttackerRef = null;
            const bestAttackersNonDCannon = PoGoAPI.GetBestAttackersDynamax(pokemonInfo, pokemonList, dmaxPokemon, raidMode, allMoves, types, weather, false, customBossCPM, false, customBossHP, customEGM, parseInt(level) ,pokebox);
            if (dCannon && !bestAttackerReference) {
                bestAttackerRef = bestAttackersNonDCannon ? bestAttackersNonDCannon[0] : null;
            } else if (!dCannon) {
                bestAttackerRef = null;
            }
            const bestAttackersDCannon = PoGoAPI.GetBestAttackersDynamax(pokemonInfo, pokemonList, dmaxPokemon, raidMode, allMoves, types, weather, false, customBossCPM, dCannon, customBossHP, customEGM, parseInt(level) ,pokebox);
             
            setBestAttackers(bestAttackersDCannon);

            //console.log(bestAttackerRef);

            setBestAttackerReference(bestAttackerRef);
        }}, [dCannon]);

    const attackersToShow = showBestAttackers ? bestAttackers : bestAttackers?.slice(0, 5);
    const defendersToShow = showBestDefenders ? defenderList : defenderList?.slice(0, 5);


    const handleSwitch = (checked: boolean, handle: any, linkSection: string) => {
        handle(checked);
        defenderList?.sort((a: any, b: any) => {
            if (checked) {
                if (TankScorePenalization(a) * a.tankScore > TankScorePenalization(b) * b.tankScore) return 1;
                if (TankScorePenalization(a) * a.tankScore < TankScorePenalization(b) * b.tankScore) return -1;
                return 0;
            } else {
                return a.tankScore - b.tankScore;
            }
        });
        const newSearchParams = new URLSearchParams(window.location.search);
        newSearchParams.set(linkSection, checked.toString());
        const pathname = window.location.pathname;
        PoGoAPI.updateSearchParams(newSearchParams, pathname);
    }

    const handleSlider = (value: number, handle: any, linkSection: string) => {
        handle(value);
        defenderList?.sort((a: any, b: any) => {
            if (prioritiseFast) {
                if (TankScorePenalization(a) * a.tankScore > TankScorePenalization(b) * b.tankScore) return 1;
                if (TankScorePenalization(a) * a.tankScore < TankScorePenalization(b) * b.tankScore) return -1;
                return 0;
            } else {
                return a.tankScore - b.tankScore;
            }
        });
        const newSearchParams = new URLSearchParams(window.location.search);
        newSearchParams.set(linkSection, value.toString());
        const pathname = window.location.pathname;
        PoGoAPI.updateSearchParams(newSearchParams, pathname);
    }

    function handleLevelChange(value: string): void {
        setLevel(value);

        const newSearchParams = new URLSearchParams(window.location.search);
        newSearchParams.set("level", value);
        const pathname = window.location.pathname;
        PoGoAPI.updateSearchParams(newSearchParams, pathname);
    }

    function handleRankingConfig(value: string): void {
        setRankingDisplay(value);
        
        defenderList?.sort((a: any, b: any) => {
            if (value === "HP_DMG") {
                return a.tankScore - b.tankScore;
            } else if (value === "HP_PERCENT") {
                return (getHPPercent(a.tankScore, a.pokemon.stats.baseStamina, a.pokemon.pokemonId) - getHPPercent(b.tankScore, b.pokemon.stats.baseStamina, b.pokemon.pokemonId));
            } else if (value === "AVG") {
                return getAverageTankScore(a.tankScore, getHPPercent(a.tankScore, a.pokemon.stats.baseStamina, a.pokemon.pokemonId)) - getAverageTankScore(b.tankScore, getHPPercent(b.tankScore, b.pokemon.stats.baseStamina, b.pokemon.pokemonId));
            }
            return 0;
        });
        
        const newSearchParams = new URLSearchParams(window.location.search);
        newSearchParams.set("ranking_display", value);
        const pathname = window.location.pathname;
        PoGoAPI.updateSearchParams(newSearchParams, pathname);
    }

    const GetLargeTankiness = (defender: any) => {
        if (rankingDisplay === "HP_DMG") {
            return (defender.large* (prioritiseFast ? TankScorePenalization(defender) : 1)).toFixed(2);
        } else if (rankingDisplay === "HP_PERCENT") {
            return (100 / getHPPercent(defender.large, defender.pokemon.stats.baseStamina, defender.pokemon.pokemonId)* (prioritiseFast ? TankScorePenalization(defender) : 1)).toFixed(2);
        } else if (rankingDisplay === "AVG") {
            return (getAverageTankScore(defender.large, getHPPercent(defender.large, defender.pokemon.stats.baseStamina, defender.pokemon.pokemonId))* (prioritiseFast ? TankScorePenalization(defender) : 1)).toFixed(2);
        }
        return 0;
    }

    const GetTargetBestTankiness = (defender: any) => {
        if (rankingDisplay === "HP_DMG") {
            return (defender.targetBest * (prioritiseFast ? TankScorePenalization(defender) : 1)).toFixed(2);
        } else if (rankingDisplay === "HP_PERCENT") {
            return (100 / getHPPercent(defender.targetBest, defender.pokemon.stats.baseStamina, defender.pokemon.pokemonId) * (prioritiseFast ? TankScorePenalization(defender) : 1)).toFixed(2);
        } else if (rankingDisplay === "AVG") {
            return (getAverageTankScore(defender.targetBest, getHPPercent(defender.targetBest, defender.pokemon.stats.baseStamina, defender.pokemon.pokemonId)) * (prioritiseFast ? TankScorePenalization(defender) : 1)).toFixed(2);
        }
        return 0;
    }

    const GetTargetWorstTankiness = (defender: any) => {
        if (rankingDisplay === "HP_DMG") {
            return (defender.targetWorst * (prioritiseFast ? TankScorePenalization(defender) : 1)).toFixed(2);
        } else if (rankingDisplay === "HP_PERCENT") {
            return (100 / getHPPercent(defender.targetWorst, defender.pokemon.stats.baseStamina, defender.pokemon.pokemonId) * (prioritiseFast ? TankScorePenalization(defender) : 1)).toFixed(2);
        } else if (rankingDisplay === "AVG") {
            return (getAverageTankScore(defender.targetWorst, getHPPercent(defender.targetWorst, defender.pokemon.stats.baseStamina, defender.pokemon.pokemonId)) * (prioritiseFast ? TankScorePenalization(defender) : 1)).toFixed(2);
        }
        return 0;
    }

    const GetTargetAverageTankiness = (defender: any) => {
        if (rankingDisplay === "HP_DMG") {
            return ((defender.targetAvg * (prioritiseFast ? TankScorePenalization(defender) : 1))).toFixed(2);
        } else if (rankingDisplay === "HP_PERCENT") {
            return (100 / getHPPercent(defender.targetAvg, defender.pokemon.stats.baseStamina, defender.pokemon.pokemonId) * (prioritiseFast ? TankScorePenalization(defender) : 1)).toFixed(2);
        } else if (rankingDisplay === "AVG") {
            return (getAverageTankScore(defender.targetAvg, getHPPercent(defender.targetAvg, defender.pokemon.stats.baseStamina, defender.pokemon.pokemonId)) * (prioritiseFast ? TankScorePenalization(defender) : 1)).toFixed(2);
        }
    }

    const GetTankScore = (defender: any): string => {
        if (rankingDisplay === "HP_DMG") {
            return (defender.tankScore * (prioritiseFast ? TankScorePenalization(defender) : 1)).toFixed(2);
        } else if (rankingDisplay === "HP_PERCENT") {
            return (100 / getHPPercent(defender.tankScore, defender.pokemon.stats.baseStamina, defender.pokemon.pokemonId) * (prioritiseFast ? TankScorePenalization(defender) : 1)).toFixed(2);
        } else if (rankingDisplay === "AVG") {
            return (getAverageTankScore(defender.tankScore, getHPPercent(defender.tankScore, defender.pokemon.stats.baseStamina, defender.pokemon.pokemonId)) * (prioritiseFast ? TankScorePenalization(defender) : 1)).toFixed(2);
        }
        return "0.00";
    }

   

    const GetColorForDefender = (defender: any) => {
        if (sortByEPT) {
            let eptShroom = defender.chargedMove.cycleTotalMEWithMushroom / (defender.chargedMove.cycleDuration / 500);
            if (eptShroom > 1) {
                return "violet";
            } else if (eptShroom == 1) {
                return "green";
            } else {
                return "red";
            }
        } else {
            if (rankingDisplay === "HP_PERCENT") {
                return (GetValueToShow(defender)) === 1 * GetValueToShow(defendersToShow[0]) ? "violet" :
                (GetValueToShow(defender)) > 0.75 * GetValueToShow(defendersToShow[0]) ? "green" :
                (GetValueToShow(defender)) > 0.6 * GetValueToShow(defendersToShow[0]) ? "yellow" :
                (GetValueToShow(defender)) > 0.5 * GetValueToShow(defendersToShow[0]) ? "orange" : "red";
            } else {
                return (GetValueToShow(defender)) == 100 ? "violet" :
                (GetValueToShow(defender)) > 75 ? "green" :
                (GetValueToShow(defender)) > 60 ? "yellow" :
                (GetValueToShow(defender)) > 50 ? "orange" : "red";
            }
        }

    }



    function GetValueToShow(defender: any, noshroom: boolean = false): number {
        if (sortByEPT) {
            let ept = 0;
            if (noshroom) {
                ept = defender.chargedMove.cycleTotalME / (defender.chargedMove.cycleDuration / 500);
            } else {
                ept = defender.chargedMove.cycleTotalMEWithMushroom / (defender.chargedMove.cycleDuration / 500);
            }
            let bestEpt = defendersToShow[0].chargedMove.cycleTotalMEWithMushroom / (defendersToShow[0].chargedMove.cycleDuration / 500);
            ept = (ept / bestEpt) * 100;
            return ept;
        } else {
            if (rankingDisplay === "HP_DMG") {
            return parseFloat(GetTankScore(defendersToShow[0])) / parseFloat(GetTankScore(defender)) * 100 ;
            } else if (rankingDisplay === "HP_PERCENT") {
                return parseFloat(GetTankScore(defender)) / parseFloat(GetTankScore(defendersToShow[0])) * 100 ;
            } else if (rankingDisplay === "AVG") {
                return parseFloat(GetTankScore(defendersToShow[0])) / parseFloat(GetTankScore(defender)) * 100 ;
            } else {
                return 100;
            }
        }
    }

    /* 
    function GetValueToShow(defender: any, noshroom: boolean = false): number {
        if (orderByBulk) {
            return 100 * (PoGoAPI.GetBulk(defender.pokemon, [40,15,15,15], types, currentType, currentExtraHPForPokemon(defender.pokemon.pokemonId)) /
            PoGoAPI.GetBulk(defendersToShow[0].pokemon, [40,15,15,15], types, currentType, currentExtraHPForPokemon(defendersToShow[0].pokemon.pokemonId)));
        } else {
            let ept = 0;
            if (noshroom) {
                ept = defender.chargedMove.cycleTotalME / (defender.chargedMove.cycleDuration / 500);
            } else {
                ept = defender.chargedMove.cycleTotalMEWithMushroom / (defender.chargedMove.cycleDuration / 500);
            }
            let bestEpt = defendersToShow[0].chargedMove.cycleTotalMEWithMushroom / (defendersToShow[0].chargedMove.cycleDuration / 500);
            ept = (ept / bestEpt) * 100;
            return ept;
        }
    }
    */

    return (
        <>
        {everythingLoaded ? (
            <div className="flex flex-col flex-row items-center justify-center space-y-4">
                <div className="flex flex-row items-center justify-center space-x-4">
                <Image unoptimized src="https://i.imgur.com/aIGLQP3.png" alt="Favicon" className="inline-block mr-2 favicon" width={32} height={32} />
                    <a href="/pokemon-go-damage-calculator">    
                        <h1 className="title">
                        PokéChespin Max Rankings
                        </h1>
                    </a>
                <Image unoptimized src="https://i.imgur.com/aIGLQP3.png" alt="Favicon" className="inline-block mr-2 favicon" width={32} height={32} />
                </div>
                <p className="linktext">Made by <a className="link" href="https://github.com/CreatorBeastGD">CreatorBeastGD</a></p>
                
                <Navbar/>
                <h1 className="text-2xl font-bold">Best Attackers and Defenders for {PoGoAPI.getPokemonNamePB(pokemonInfo?.pokemonId, allEnglishText)}</h1>
                <a href={`/dynamax${window.location.search}`} className="w-full py-2 text-center text-white bg-primary rounded-lg mt-4 mb-4">
                    Go to Max Battles Calculator
                </a>
                <div className={withServer ? "grid grid-cols-1 md:grid-cols-2 gap-4 items-start big-box" : "flex responsive-test space-y-4 md:space-x-4 big-box"}>
                    <Card className={withServer ? "md:col-span-2 w-full" : "md:w-1/2 w-full"}>
                        <CardHeader className="text-xl font-bold">{PoGoAPI.getPokemonNamePB(pokemonInfo?.pokemonId, allEnglishText)}'s moves</CardHeader>
                        <CardContent>
                        <Image
                            unoptimized
                            className={"rounded-lg shadow-lg mb-4  border  p-2 "}
                            src={ PoGoAPI.getPokemonImageByID(pokemonInfo?.pokemonId, imageLinks )}
                            alt={pokemonInfo?.pokemonId + " | Pokémon GO Damage Calculator"}
                            width={150}
                            height={150}
                            style={{ objectFit: 'scale-down', width: '200px', height: '200px' }}
                        />
                        {generalMode ? (
                            <div>
                                <h3 className="text-xl font-bold ">No moves were selected.</h3>
                            </div>
                        ) :(
                            <div className="flex flex-row space-x-4">
                                <div>
                                    <h3 className="text-xl font-bold ">Large Move:</h3>
                                    {largeMove && (
                                        <Card key={largeMove} className={`mb-4`}>
                                        <CardHeader>
                                            <CardTitle>{PoGoAPI.formatMoveName((PoGoAPI.getMovePBByID(largeMove?.moveId, allMoves)).moveId)}{(pokemonInfo?.eliteCinematicMove ?? []).includes(largeMove) ? " *" : ""}</CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <CardDescription>Type: <TypeBadge type={PoGoAPI.formatTypeName((PoGoAPI.getMovePBByID(largeMove?.moveId, allMoves)).type)} /></CardDescription>
                                            <CardDescription>Power: {(PoGoAPI.getMovePBByID(largeMove?.moveId, allMoves)).power}</CardDescription>
                                            <CardDescription>Duration: {PoGoAPI.getMovePBByID(largeMove?.moveId, allMoves).durationMs / 1000}s</CardDescription>

                                            <CardDescription>Energy cost: {(-(PoGoAPI.getMovePBByID(largeMove?.moveId, allMoves)).energyDelta) > -100 ? (-(PoGoAPI.getMovePBByID(largeMove?.moveId, allMoves)).energyDelta) : 0}</CardDescription>
                                            <div className="w-full flex flex-row justify-between mt-2 space-x-2">
                                            {(-(PoGoAPI.getMovePBByID(largeMove?.moveId, allMoves)).energyDelta) <= 100 && (
                                                <TypeBadge type={PoGoAPI.formatTypeName((PoGoAPI.getMovePBByID(largeMove?.moveId, allMoves)).type)} show={false} />
                                            )}
                                            {(-(PoGoAPI.getMovePBByID(largeMove?.moveId, allMoves)).energyDelta) <= 50 && (
                                                <TypeBadge type={PoGoAPI.formatTypeName((PoGoAPI.getMovePBByID(largeMove?.moveId, allMoves)).type)} show={false} />
                                            )}
                                            {(-(PoGoAPI.getMovePBByID(largeMove?.moveId, allMoves)).energyDelta) <= 33 && (
                                                <TypeBadge type={PoGoAPI.formatTypeName((PoGoAPI.getMovePBByID(largeMove?.moveId, allMoves)).type)} show={false} />
                                            )}
                                            </div>

                                        </CardContent>
                                    </Card>    
                                    )}
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold ">Targeted Move:</h3>
                                    <Card key={targetedMove} className={`mb-4`}>
                                        <CardHeader>
                                            <CardTitle>{PoGoAPI.formatMoveName((PoGoAPI.getMovePBByID(targetedMove?.moveId, allMoves)).moveId)}{(pokemonInfo?.eliteCinematicMove ?? []).includes(targetedMove) ? " *" : ""}</CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <CardDescription>Type: <TypeBadge type={PoGoAPI.formatTypeName((PoGoAPI.getMovePBByID(targetedMove?.moveId, allMoves)).type)} /></CardDescription>
                                            <CardDescription>Power: {(PoGoAPI.getMovePBByID(targetedMove?.moveId, allMoves)).power}</CardDescription>
                                            <CardDescription>Duration: {PoGoAPI.getMovePBByID(targetedMove?.moveId, allMoves).durationMs / 1000}s</CardDescription>

                                            <CardDescription>Energy cost: {(-(PoGoAPI.getMovePBByID(targetedMove?.moveId, allMoves)).energyDelta) > -100 ? (-(PoGoAPI.getMovePBByID(targetedMove?.moveId, allMoves)).energyDelta) : 0}</CardDescription>
                                            <div className="w-full flex flex-row justify-between mt-2 space-x-2">
                                            {(-(PoGoAPI.getMovePBByID(targetedMove?.moveId, allMoves)).energyDelta) <= 100 && (
                                                <TypeBadge type={PoGoAPI.formatTypeName((PoGoAPI.getMovePBByID(targetedMove?.moveId, allMoves)).type)} show={false} />
                                            )}
                                            {(-(PoGoAPI.getMovePBByID(targetedMove?.moveId, allMoves)).energyDelta) <= 50 && (
                                                <TypeBadge type={PoGoAPI.formatTypeName((PoGoAPI.getMovePBByID(targetedMove?.moveId, allMoves)).type)} show={false} />
                                            )}
                                            {(-(PoGoAPI.getMovePBByID(targetedMove?.moveId, allMoves)).energyDelta) <= 33 && (
                                                <TypeBadge type={PoGoAPI.formatTypeName((PoGoAPI.getMovePBByID(targetedMove?.moveId, allMoves)).type)} show={false} />
                                            )}
                                            </div>

                                        </CardContent>
                                    </Card>
                                </div>
                            </div>
                        )}
                        {(raidMode === "raid-custom-dmax" || raidMode === "raid-custom-gmax") && (
                            <div className="mt-4 mb-4 p-4 border border-gray-300 rounded-lg bg-gray-50">
                                <h3 className="text-lg font-bold mb-2">Custom Boss Settings</h3>
                                <p>Attack Multiplier: {customBossAtkMult}</p>
                                <p>CP Multiplier: {customBossCPM}</p>
                                <p>HP: {customBossHP}</p>
                                <p>Energy Gain Multiplier: {customEGM}</p>
                            </div>
                        )}
                        <h3 className="text-xl font-bold ">{getStars(raidMode)} Max Battle</h3>
                        <Separator className="mt-4"/>
                        <CardDescription className="space-y-3 mb-4 mt-4">
                            <p>This calculations don't take in account Friendship Bonus and Helper Bonus. Weather Boost affects both best Attackers and best Tanks</p>
                            {!generalMode && (<p>{PoGoAPI.getPokemonNamePB(pokemonInfo?.pokemonId, allEnglishText)}'s best Tanks with {PoGoAPI.getMoveNamePB(largeMove?.moveId, allEnglishText)} as a Large Move and {PoGoAPI.getMoveNamePB(targetedMove?.moveId, allEnglishText)} as a Targeted Move are the shown here. These tanks can vary depending on the Boss' moveset.</p>)}
                            <p>Damage shown in each Pokémon is the damage dealt with their Max Move.</p>
                            <p>"Percent to Best" represents how close one attacker is to the best one.</p>
                            <p>"Large Hits to Faint" is the tankiness of the Pokémon with their Large Move. This number represents how many times a Pokémon can be hit before fainting. (Ex. 5.2 means 5 hits and the next hit will cause it to faint)</p>
                            <p>"Target Hits to Faint" is the average tankiness of the Pokémon against their Target Move. This number represents how many times a Pokémon can be hit before fainting from one Targeted Move when dodged, averaging between best (x0.3 reduction) and worst (x0.6 reduction) case scenario.</p>
                            <p>"Tank Score" is the average of Large Hits to Faint and Target Hits to Faint. Higher scores are better.</p>
                            <p>"Players in the Team" assumes every other player is using a 0.5s fast attack for max meter charging. The higher the players in a team, the less having a slow tank affects the group's performance. This setting is applied if "Prioritise Fast Attacks for Tanks" is checked.</p>
                            <p>"Use Dynamax Cannon Adventure Effect" adds one extra shield to all compatible Pokémon and will increase 100 power to all compatible attacker moves.</p>
                            
                        </CardDescription>
                        <button onClick={copyLinkToClipboard} className="w-full py-2 text-white bg-primary rounded-lg space-y-4 mb-4">
                            Copy ranking link
                        </button>

                        <p className="italic  text-sm mb-4"><Switch onCheckedChange={(checked) => handleSwitch(checked, setDCannon, "dynamax_cannon")} checked={dCannon} /> Use Dynamax Cannon Adventure Effect</p>
                        
                        <p className="italic  text-sm ">Tank Ranking shown</p>
                        <select onChange={(e) => handleRankingConfig(e.target.value)} value={rankingDisplay} className="mb-4 bg-white dark:bg-gray-800 dark:border-gray-700 border border-gray-200 p-2 rounded-lg">
                            <option key={"HP_PERCENT"} value={"HP_PERCENT"}>Hits to Faint from an Attack</option>
                            <option key={"HP_DMG"} value={"HP_DMG"}>HP taken from an Attack</option>
                        </select>

                        {(rankingDisplay === "HP_PERCENT" || rankingDisplay === "AVG") && (
                            <>
                            <p className="italic  text-sm mb-4"><Switch onCheckedChange={(checked) => handleSwitch(checked, setZamaExtraShield, "zamazenta_extra_shield")} checked={zamaExtraShield} /> Include Zamazenta - Crowned Shield's Extra Shield</p>
                        <p className="italic  text-sm ">Shield Amount: {extraHP}</p>
                        <Slider onValueChange={(value) => handleSlider(value[0], setExtraHP, "extra_shields")} value={[extraHP]} max={180} step={60} min={0} className="w-[60%] mb-4 mr-2 " color="bg-black"/>
                            </>)
                        }

                        <p className="italic  text-sm mb-4"><Switch onCheckedChange={(checked) => handleSwitch(checked, setPrioritiseFast, "prioritise_fast_attack")} checked={prioritiseFast} /> Prioritise Fastest Attacks for Tanks</p>
                        
                        
                        <p className="italic  text-sm ">Players in the team: {playersInTeam}</p>
                        <Slider onValueChange={(value) => handleSlider(value[0], setPlayersInTeam, "players_in_team")} value={[playersInTeam]} max={4} step={1} min={1} className="w-[60%] mb-4 mr-2 " color="bg-black"/>
                        
                        {!pokeboxReadyAndShowing && 
                            (
                                <>
                                <p className="italic  text-sm ">Pokémon Level</p>
                                <select onChange={(e) => handleLevelChange(e.target.value)} value={level} className="mb-4 bg-white dark:bg-gray-800 dark:border-gray-700 border border-gray-200 p-2 rounded-lg">
                                    <option key={"20"} value={"20"}>Level 20</option>
                                    <option key={"30"} value={"30"}>Level 30</option>
                                    <option key={"40"} value={"40"}>Level 40</option>
                                    <option key={"50"} value={"50"}>Level 50</option>
                                </select>
                                </>
                            )                            
                        }

                        
                        
                        </CardContent>
                    </Card>
                    <Card className={withServer ? "w-full" : "md:w-1/2 w-full"}>
                        <CardHeader className="text-xl font-bold">Best Attackers</CardHeader>
                        <CardContent>
                            <CardDescription className="space-y-3 mb-4">
                                <p>These are the best attackers to use against {PoGoAPI.getPokemonNamePB(pokemonInfo?.pokemonId, allEnglishText)} in a {getStars(raidMode)} Max Battle under {weather.toLowerCase().replaceAll("_", " ")} weather.</p>
                                <p>The best Charged Move for a Pokémon will show if it provides a higher Energy Per Turn (EPT) than only using Fast Moves. A Charged Move will show in <span className="font-bold text-red-600">bold red</span> if it requires a Mushroom to be effective. {!pokeboxReadyAndShowing && <span>This list considers all Pokémon are at Level {level} with perfect IVs.</span>}</p>
                            </CardDescription>
                            
                            <div className="flex flex-row items-center justify-center ">
                                <div className="flex flex-col items-center justify-center space-y-4">
                                    
                                    
                                    <div className="flex flex-row items-center justify-between space-x-4 w-full">
                                        <button onClick={toggleShowAllAttackers} className="w-full py-2 text-white bg-primary rounded-lg space-y-4 mt-4 text-sm">
                                            {showBestAttackers ? "Show Top 5 only" : "Show All"}
                                        </button>
                                    </div>
                                    {attackersToShow?.map((attacker: any, index: number) => (
                                        <Card key={index} className="w-full">
                                            <div className="flex flex-row items-center justify-between space-x-4 w-full p-4">
                                                <Image
                                                    unoptimized
                                                    className={"rounded-lg shadow-lg mb-4 mt-4 border "}
                                                    src={ PoGoAPI.getPokemonImageByID(attacker?.pokemon.pokemonId, imageLinks, (attacker.pbID ? PoGoAPI.FromID(pokebox, attacker.pbID).isShiny : false))}
                                                    alt={attacker?.pokemon.pokemonId + " | Pokémon GO Damage Calculator"}
                                                    width={80}
                                                    height={80}
                                                    style={{ objectFit: 'scale-down', width: '80px', height: '80px' }}
                                                />
                                                
                                                <div className="space-y-1 w-full">
                                                    <div className="flex flex-row items-center justify-between space-x-4">
                                                        <div>
                                                            <h3 className=" font-bold "><TypeBadge type={PoGoAPI.formatTypeName((PoGoAPI.getMovePBByID(attacker.maxMove.moveId, allMoves)).type)} customtext={" "} dot={true} />  {attacker.pbID ? PoGoAPI.FromID(pokebox, attacker.pbID).customName ? PoGoAPI.FromID(pokebox, attacker.pbID).customName : PoGoAPI.getPokemonNamePB(attacker?.pokemon.pokemonId, allEnglishText) : PoGoAPI.getPokemonNamePB(attacker?.pokemon.pokemonId, allEnglishText)}<span className="text-sm italic text-gray-500">{attacker.pbID ? " (Lv. " + PoGoAPI.FromID(pokebox, attacker.pbID).stats.level + ")" : ""}</span></h3>
                                                            <p className="text-xs italic ">w/ {PoGoAPI.formatMoveName((PoGoAPI.getMovePBByID(attacker.quickMove.moveId, allMoves)).moveId)} {(attacker.chargedMove.ept >= 1 || attacker.chargedMove.needsMushroom) ? <span className={attacker.chargedMove.needsMushroom ? "font-bold text-red-600" : ""}>& {PoGoAPI.formatMoveName((PoGoAPI.getMovePBByID(attacker.chargedMove.move.moveId, allMoves)).moveId)}</span> : ''} </p>
                                                        </div>
                                                        
                                                        <p className="text-sm italic textgray">#{index+1}</p>
                                                    </div>
                                                    <Separator className="mt-1 mb-1"/>
                                                    
                                                    <div className="flex flex-row items-center justify-between space-x-4">
                                                        <p className="text-sm font-bold">Max Move</p>
                                                        <p className="text-sm">{(attacker.pokemon.pokemonId).endsWith("GIGANTAMAX") ? "G-Max" : "Max"} {PoGoAPI.getMoveNamePB(attacker.maxMove.moveId, allEnglishText)}</p>
                                                    </div>
                                                    
                                                    <div className="flex flex-row items-center justify-between space-x-4">

                                                        <h3 className="text-sm font-bold ">Damage</h3>
                                                        <p className="text-sm">{attacker.damage}</p>
                                                    </div>
                                                    <Separator/>
                                                    <div className="flex flex-row items-center justify-between space-x-4">
                                                        
                                                        <h3 className="font-bold ">Percent to Best</h3>
                                                        <p className="font-bold ">
                                                            {((attacker.damage / (bestAttackerReference ? bestAttackerReference.damage : bestAttackers[0].damage)) * 100).toFixed(2).split('.')[0]}
                                                            <span className="text-xs align-top">.{((attacker.damage / (bestAttackerReference ? bestAttackerReference.damage : bestAttackers[0].damage)) * 100).toFixed(2).split('.')[1]}</span>%
                                                        </p>
                                                    </div>
                                                    <div className="w-full">
                                                        <Progress color={(attacker.damage / attackersToShow[0].damage) === 1 ? "violet" : (attacker.damage / bestAttackers[0].damage) > 0.75 ? "green" : (attacker.damage / bestAttackers[0].damage) > 0.6 ? "yellow" : (attacker.damage / bestAttackers[0].damage) > 0.5 ? "orange" : "red"} value={(attacker.damage / bestAttackers[0].damage) * 100}/>
                                                    </div>
                                                </div>
                                            </div>
                                        </Card>
                                    ))}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    {withServer && <MaxRankingBeside list="attackers" own={bestAttackers} ownMs={ownTimes.current.attackers} showAll={showBestAttackers} {...serverRanking} />}
                    <Card className={withServer ? "w-full" : "md:w-1/2 w-full"}>
                        <CardHeader className="text-xl font-bold">Best {sortByEPT ? "Chargers" : ("Tanks" + (showGeneralBestDefenders ? " in general" : ""))}</CardHeader>
                        <CardContent>
                            <CardDescription className="space-y-3 mb-4">
                                <p>These are the best {sortByEPT ? "chargers" : "tanks"} to use against {PoGoAPI.getPokemonNamePB(pokemonInfo?.pokemonId, allEnglishText)} in a {getStars(raidMode)} Max Battle under {weather.toLowerCase().replaceAll("_", " ")} weather.</p>
                                <p>The best Charged Move for a Pokémon will show if it provides a higher Energy Per Turn (EPT) than only using Fast Moves. A Charged Move will show in <span className="font-bold text-red-600">bold red</span> if it requires a Mushroom to be effective. {!pokeboxReadyAndShowing && <span>This list considers all Pokémon are at Level {level} with perfect IVs.</span>}</p>
                            </CardDescription>
                            <div className="flex flex-row items-center justify-center ">
                                <div className="flex flex-col items-center justify-center space-y-4">
                                    
                                    <div className="flex flex-row items-center justify-between space-x-4 w-full">
                                        <button onClick={toggleShowAllDefenders}  className="w-full py-2 text-white bg-primary rounded-lg space-y-4 mt-4 text-sm">
                                            {showBestDefenders ? "Top 5" : "All"}
                                        </button>
                                        
                                        {!generalMode && (<button onClick={toggleGeneralDefenders}  className="w-full py-2 text-white bg-primary rounded-lg space-y-4 mt-4 text-sm">
                                            {showGeneralBestDefenders ? "Moveset" : "General"}
                                        </button>)}

                                        

                                        <button onClick={toggleSortByEPT}  className="w-full py-2 text-white bg-primary rounded-lg space-y-4 mt-4 text-sm">
                                            {sortByEPT ? "Tanks" : "Chargers"}
                                        </button>
                                    </div>
                                    {defendersToShow?.map((defender: any, index: number) => (
                                        
                                        <Card className="w-full " key={index}>
                                            <div  className="flex flex-row items-center justify-between space-x-4 w-full p-4">
                                                <Image
                                                    unoptimized
                                                    className={"rounded-lg shadow-lg mb-4 mt-4 border"}
                                                    src={ PoGoAPI.getPokemonImageByID(defender?.pokemon.pokemonId, imageLinks, (defender.pbID ? PoGoAPI.FromID(pokebox, defender.pbID).isShiny : false))}
                                                    alt={defender?.pokemon.pokemonId + " | Pokémon GO Damage Calculator"}
                                                    width={50}
                                                    height={50}
                                                    style={{ objectFit: 'scale-down', width: '80px', height: '80px' }}
                                                />
                                                <div className="space-y-1 w-full">
                                                    <div className="flex flex-row items-center justify-between space-x-4">
                                                        <div>
                                                            <h3 className="font-bold "><TypeBadge type={PoGoAPI.formatTypeName((PoGoAPI.getMovePBByID(defender.fastMove.moveId, allMoves)).type)} customtext={" "} dot={true} />  {defender.pbID ? PoGoAPI.FromID(pokebox, defender.pbID).customName ? PoGoAPI.FromID(pokebox, defender.pbID).customName : PoGoAPI.getPokemonNamePB(defender?.pokemon.pokemonId, allEnglishText) : PoGoAPI.getPokemonNamePB(defender?.pokemon.pokemonId, allEnglishText)}<span className="text-sm italic text-gray-500">{defender.pbID ? " (Lv. " + PoGoAPI.FromID(pokebox, defender.pbID).stats.level + ")" : ""}</span></h3>
                                                            <p className="text-xs italic ">w/ {PoGoAPI.formatMoveName((PoGoAPI.getMovePBByID(defender.fastMove.moveId, allMoves)).moveId)} ({(defender.fastMove.durationMs / 1000)}s) {(defender.chargedMove.ept >= 1 || defender.chargedMove.needsMushroom) ? <span className={defender.chargedMove.needsMushroom ? "font-bold text-red-600" : ""}>& {PoGoAPI.formatMoveName((PoGoAPI.getMovePBByID(defender.chargedMove.move.moveId, allMoves)).moveId)}</span> : ''} </p>
                                                            {sortByEPT && (
                                                                <>
                                                                <Separator className="mt-1 mb-1"/>
                                                                    <p className="text-xs italic ">{defender.chargedMove.cycleTotalME.toFixed(2)}ME (<span className="font-bold text-red-600">{defender.chargedMove.cycleTotalMEWithMushroom.toFixed(2)}ME</span>) in {(defender.chargedMove.cycleDuration / 1000).toFixed(2)}s</p>
                                                                    <p className="text-xs italic ">{(defender.chargedMove.cycleTotalME / (defender.chargedMove.cycleDuration / 500)).toFixed(2)}EPT -&gt; <span className="font-bold text-red-600">{(defender.chargedMove.cycleTotalMEWithMushroom / (defender.chargedMove.cycleDuration / 500)).toFixed(2)}EPT</span> </p>
                                                                </>
                                                                )}
                                                        </div>
                                                        <p className="text-sm italic textgray">#{index+1}</p>
                                                    </div>
                                                    <Separator className="mt-1 mb-1"/>
                                                    <div className="flex flex-row items-center justify-between space-x-4">
                                                        <h3 className="text-sm font-bold ">Large {rankingDisplay === "HP_PERCENT" ? "Hits to Faint" : "HP"}</h3>
                                                        <p className={(defender.fastMove.durationMs > 500 && prioritiseFast ? "text-red-600 text-sm" : "text-sm")}>{GetLargeTankiness(defender)}</p>
                                                    </div>
                                                    <div className="flex flex-row items-center justify-between space-x-4">
                                                        <h3 className="text-sm font-bold ">Target {rankingDisplay === "HP_PERCENT" ? "HtF" : "HP"}</h3>
                                                        <p className={(defender.fastMove.durationMs > 500 && prioritiseFast ? "text-red-600 text-sm" : "text-sm")}>{GetTargetBestTankiness(defender)} / {GetTargetWorstTankiness(defender)} <span className={"text-xs"}>(avg. {GetTargetAverageTankiness(defender)})</span></p>
                                                    </div>
                                                    <Separator/>
                                                    <div className="flex flex-row items-center justify-between space-x-4">
                                                        <h3 className="font-bold ">{sortByEPT ? "EPT" : "Tank Score"}</h3>
                                                        <p className={"font-bold " + (defender.fastMove.durationMs > 500 && prioritiseFast ? "text-red-600" : "")}>
                                                        {
                                                            (() => {
                                                            const value = (sortByEPT ? (defender.chargedMove.cycleTotalMEWithMushroom / (defender.chargedMove.cycleDuration / 500)) : parseFloat(GetTankScore(defender)));
                                                            const [intPart, decPart] = value.toFixed(2).split(".");
                                                            return (
                                                                <>
                                                                {intPart}
                                                                <span className="text-xs align-top">.{decPart}</span>
                                                                </>
                                                            );
                                                            })()
                                                        }
                                                        </p>
                                                    </div>
                                                    <div className={!sortByEPT ? "relative" : "relative pb-3"}>
                                                            {sortByEPT && <Progress className="absolute top-0 left-0" color={"red"} value={GetValueToShow(defender)}/>}
                                                            <Progress  color={GetColorForDefender(defender)} value={GetValueToShow(defender, true)}/>
                                                            {sortByEPT && (() => {
                                                                const bestEpt = defendersToShow[0].chargedMove.cycleTotalMEWithMushroom / (defendersToShow[0].chargedMove.cycleDuration / 500);
                                                                const oneEptPosition = (1 / bestEpt) * 100;
                                                                return oneEptPosition <= 100 && (
                                                                    
                                                                    <>
                                                                    <span
                                                                        className="pointer-events-none absolute top-0 z-10 h-2 w-0.5 -translate-x-1/2 bg-white dark:bg-gray-800"
                                                                        style={{ left: `${oneEptPosition}%` }}
                                                                        aria-label="1 EPT"
                                                                    />
                                                                    <span
                                                                        className="pointer-events-none absolute z-10 whitespace-nowrap text-center text-xxs leading-none text-red-600"
                                                                        style={{
                                                                            left: `${oneEptPosition}%`,
                                                                            top: "50%",
                                                                            transform: "translateX(-50%)",
                                                                        }}
                                                                    >
                                                                        1EPT
                                                                    </span>
                                                                    
                                                                    </>
                                                                );
                                                            })()}
                                                        </div>
                                                </div>
                                            </div>
                                        </Card>
                                        
                                    ))}
                                    
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    {withServer && <MaxRankingBeside key={sortByEPT ? "chargers" : "tanks"} list={sortByEPT ? "chargers" : "tanks"} own={defenderList} ownMs={ownTimes.current[showGeneralBestDefenders || generalMode ? "general" : "chosen"]} showAll={showBestDefenders} chosenMoves={!showGeneralBestDefenders && !generalMode} {...serverRanking} />}
                </div>
                <p className="bottomtext">Version {PoGoAPI.getVersion()}</p>
                <p className="linktext">Pokémon GO API used: <a className="link" href="https://github.com/pokemon-go-api/pokemon-go-api">mario6700-pogo</a> and <a className="link" href="https://www.pokebattler.com">PokéBattler</a></p>
                <Avatar className="mb-4">
                    <AvatarImage src="https://github.com/CreatorBeastGD.png" alt="CreatorBeastGD" />
                    <AvatarFallback>CB</AvatarFallback>
                </Avatar>
                <p className="mb-4 bottomtext">Any issues? open a new issue or create a pull request on the <a className="link" href="https://github.com/CreatorBeastGD/pokemongo_damage_calculator/issues">repository</a> to help this project!</p>
                <CookieBanner/>
            </div>
        ) : (
            <div className="flex flex-col flex-row items-center justify-center space-y-4">
                <div className="flex flex-row items-center justify-center space-x-4">
                <Image unoptimized src="https://i.imgur.com/aIGLQP3.png" alt="Favicon" className="inline-block mr-2 favicon" width={32} height={32} />
                    <h1 className="title">
                    PokéChespin Max Rankings
                    </h1>
                <Image unoptimized src="https://i.imgur.com/aIGLQP3.png" alt="Favicon" className="inline-block mr-2 favicon" width={32} height={32} />
                </div>
                <p className="linktext">Made by <a className="link" href="https://github.com/CreatorBeastGD">CreatorBeastGD</a></p>
                
                <Navbar/>

                <h1 className="text-2xl font-bold">Loading best Attackers and Defenders...</h1>
                <p className="bottomtext">Version {PoGoAPI.getVersion()}</p>
                <p className="linktext">Pokémon GO API used: <a className="link" href="https://github.com/pokemon-go-api/pokemon-go-api">mario6700-pogo</a> and <a className="link" href="https://www.pokebattler.com">PokéBattler</a></p>
                <Avatar className="mb-4">
                    <AvatarImage src="https://github.com/CreatorBeastGD.png" alt="CreatorBeastGD" />
                    <AvatarFallback>CB</AvatarFallback>
                </Avatar>
                <p className="mb-4 bottomtext">Any issues? open a new issue or create a pull request on the <a className="link" href="https://github.com/CreatorBeastGD/pokemongo_damage_calculator/issues">repository</a> to help this project!</p>
                <CookieBanner/>
            </div>
        )}
        </>
    );
}
