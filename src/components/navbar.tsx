
import React  from "react";
import { NavigationMenu, NavigationMenuList
, NavigationMenuItem, NavigationMenuTrigger, NavigationMenuContent, NavigationMenuLink
} from "./ui/navigation-menu";
import Link from "next/link";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"

import { useState, useEffect } from "react";
import { Separator } from "./ui/separator";
import { ScrollArea } from "./ui/scroll-area";
import { PoGoAPI } from "../../lib/PoGoAPI";
import { Button } from "./ui/button";
import { Moon, Sun } from "lucide-react";
import { saveOwner, watchOwner } from "../../lib/pokebox/owner";

const Navbar = () => {
    const [darkMode, setDarkMode] = useState(false);

    useEffect(() => {
        setDarkMode(localStorage.getItem("darkMode") === "true");
    }, []);

    const toggleDarkMode = () => {
        const nextDarkMode = !darkMode;
        localStorage.setItem("darkMode", nextDarkMode.toString());
        document.documentElement.classList.toggle("dark", nextDarkMode);
        setDarkMode(nextDarkMode);
    };

    let [doubleFriendshipBonus, setDoubleFriendshipBonus] = useState(true);
    let [customBladeBoostAmount, setCustomBladeBoostAmount] = useState(0.1);
    let [bladeBoostAffectsMoves, setBladeBoostAffectsMoves] = useState(false);
    let [showAllPokemonAsShiny, setShowAllPokemonAsShiny] = useState(false);
    let [showAllGmax, setShowAllGmax] = useState(false);
    let [customPokemonToRankings, setCustomPokemonToRankings] = useState("");
    let [showCustomPokemonOnRankings, setShowCustomPokemonOnRankings] = useState(false);
    let [pokeboxID, setPokeboxID] = useState<string>("");
    useEffect(() => watchOwner(setPokeboxID), []);
    let [showOnlyCustomPokemonOnRankings, setShowOnlyCustomPokemonOnRankings] = useState(false);
    let [selfMegaBoost, setSelfMegaBoost] = useState(false);
    let [showDPSOnSoloRaid, setShowDPSOnSoloRaid] = useState(false);
    let [showHPOnSoloRaid, setShowHPOnSoloRaid] = useState(false);
    let [freezeRejoin, setFreezeRejoin] = useState(true);
    let [showIDs, setShowIDs] = useState(false);
    let [addAllGmaxesToGeneralRankings, setAddAllGmaxesToGeneralRankings] = useState(false);
    let [simplifyCalculationText, setSimplifyCalculationText] = useState(false);
    let [customChargedMoveChance, setCustomChargedMoveChance] = useState(false);
    let [gemless, setGemless] = useState(false);
    let [slowerSwaps, setSlowerSwaps] = useState(false);
    let [maxOrbBoost, setMaxOrbBoost] = useState("x1");

    let [allPokemonOptionLoaded, setAllPokemonOptionLoaded] = useState(false);
    let [allPokemon, setAllPokemon] = useState<any>(null);

    let [usePokeboxOnRankings, setUsePokeboxOnRankings] = useState(false);
    let [showSparkOnClickSimulation, setShowSparkOnClickSimulation] = useState(true);
    let [goldfishArt, setGoldfishArt] = useState(false);

    let [bugMessage, setBugMessage] = useState("");
    let [restartKey, setRestartKey] = useState("F");

    let [fastAttackKey, setFastAttackKey] = useState("W");
    let [chargedAttack1Key, setChargedAttack1Key] = useState("Q");
    let [chargedAttack2Key, setChargedAttack2Key] = useState("E");
    let [dodgeRightKey, setDodgeRightKey] = useState("D");
    let [dodgeLeftKey, setDodgeLeftKey] = useState("A");
    let [relobbyKey, setRelobbyKey] = useState("R");
    let [pauseKey, setPauseKey] = useState("T");
    let [openBattlePartyMenuKey, setOpenBattlePartyMenuKey] = useState("SPACE");
    let [swapPokemonSlot1Key, setSwapPokemonSlot1Key] = useState("U");
    let [swapPokemonSlot2Key, setSwapPokemonSlot2Key] = useState("I");
    let [swapPokemonSlot3Key, setSwapPokemonSlot3Key] = useState("O");
    let [swapPokemonSlot4Key, setSwapPokemonSlot4Key] = useState("J");
    let [swapPokemonSlot5Key, setSwapPokemonSlot5Key] = useState("K");
    let [swapPokemonSlot6Key, setSwapPokemonSlot6Key] = useState("L");

    let [recordingKeybind, setRecordingKeybind] = useState<[boolean, any, any]>([false, null, null]);
    let [isConfigOpen, setIsConfigOpen] = useState(false);
    let [ignoreCompletions, setIgnoreCompletions] = useState(false);

    useEffect(() => {
        const doubleFriendshipBonusStorage = localStorage.getItem("doubleFriendshipBonus");
        const customBladeBoostAmountStorage = localStorage.getItem("customBladeBoostAmount");
        const showAllPokemonAsShinyStorage = localStorage.getItem("showAllPokemonAsShiny");
        const showAllGmaxStorage = localStorage.getItem("showAllGmax");
        const customPokemonToRankingsStorage = localStorage.getItem("customPokemonToRankings");
        const showCustomPokemonOnRankingsStorage = localStorage.getItem("showCustomPokemonOnRankings");
        const showOnlyCustomPokemonOnRankingsStorage = localStorage.getItem("showOnlyCustomPokemonOnRankings");
        const selfMegaBoostStorage = localStorage.getItem("selfMegaBoost");
        const showDPSOnSoloRaidStorage = localStorage.getItem("showDPSOnSoloRaid");
        const showHPOnSoloRaidStorage = localStorage.getItem("showHPOnSoloRaid");
        const freezeRejoinStorage = localStorage.getItem("freezeRejoin");
        const showIDsStorage = localStorage.getItem("showIDs");
        const addAllGmaxesToGeneralRankingsStorage = localStorage.getItem("addAllGmaxesToGeneralRankings");
        const simplifyCalculationTextStorage = localStorage.getItem("simplifyCalculationText");
        const customChargedMoveChanceStorage = localStorage.getItem("customChargedMoveChance");
        const gemlessStorage = localStorage.getItem("gemless");
        const slowerSwapsStorage = localStorage.getItem("slowerSwaps");
        const maxOrbBoostStorage = localStorage.getItem("maxOrbBoost");
        const usePokeboxOnRankingsStorage = localStorage.getItem("usePokeboxOnRankings");
        const customBladeBoostAffectsMovesStorage = localStorage.getItem("customBladeBoostAffectsMoves");
        const showSparkOnClickSimulationStorage = localStorage.getItem("showSparkOnClickSimulation");
        const ignoreCompletionsStorage = localStorage.getItem("ignoreCompletions");

        // Set default keybinds if none are found in localStorage
        const keybinds = localStorage.getItem("keybinds");
        if (keybinds) {
            const keybindsObj = JSON.parse(keybinds);
            if (keybindsObj.fastAttack) setFastAttackKey(keybindsObj.fastAttack);
            if (keybindsObj.chargedAttack1) setChargedAttack1Key(keybindsObj.chargedAttack1);
            if (keybindsObj.chargedAttack2) setChargedAttack2Key(keybindsObj.chargedAttack2);
            if (keybindsObj.restart) setRestartKey(keybindsObj.restart);
            if (keybindsObj.dodgeRight) setDodgeRightKey(keybindsObj.dodgeRight);
            if (keybindsObj.dodgeLeft) setDodgeLeftKey(keybindsObj.dodgeLeft);
            if (keybindsObj.relobby) setRelobbyKey(keybindsObj.relobby);
            if (keybindsObj.pause) setPauseKey(keybindsObj.pause);
            if (keybindsObj.openBattlePartyMenu) setOpenBattlePartyMenuKey(keybindsObj.openBattlePartyMenu);
            if (keybindsObj.swapPokemonSlot1) setSwapPokemonSlot1Key(keybindsObj.swapPokemonSlot1);
            if (keybindsObj.swapPokemonSlot2) setSwapPokemonSlot2Key(keybindsObj.swapPokemonSlot2);
            if (keybindsObj.swapPokemonSlot3) setSwapPokemonSlot3Key(keybindsObj.swapPokemonSlot3);
            if (keybindsObj.swapPokemonSlot4) setSwapPokemonSlot4Key(keybindsObj.swapPokemonSlot4);
            if (keybindsObj.swapPokemonSlot5) setSwapPokemonSlot5Key(keybindsObj.swapPokemonSlot5);
            if (keybindsObj.swapPokemonSlot6) setSwapPokemonSlot6Key(keybindsObj.swapPokemonSlot6);
        } else {
            const defaultKeybinds = {
                fastAttack: "W",
                chargedAttack1: "Q",
                chargedAttack2: "E",
                restart: "F",
                dodgeRight: "D",
                dodgeLeft: "A",
                relobby: "R",
                pause: "T",
                openBattlePartyMenu: "SPACE",
                swapPokemonSlot1: "U",
                swapPokemonSlot2: "I",
                swapPokemonSlot3: "O",
                swapPokemonSlot4: "J",
                swapPokemonSlot5: "K",
                swapPokemonSlot6: "L",
            };
            localStorage.setItem("keybinds", JSON.stringify(defaultKeybinds));
        }

        const showPokebattlerSpritesStorage = localStorage.getItem("showPokebattlerSprites");
        if (showPokebattlerSpritesStorage) {
            localStorage.setItem("showPokebattlerSprites", showPokebattlerSpritesStorage);
        }

        const raidStyleStorage = localStorage.getItem("raidGameStyle");
        if (!raidStyleStorage) {
            localStorage.setItem("raidGameStyle", "true");
        }

        const raidAnimationDurationStorage = localStorage.getItem("raidGameEnemyAnimationDuration");
        if (!raidAnimationDurationStorage) {
            localStorage.setItem("raidGameEnemyAnimationDuration", "false");
        }

        const raidHPValuesStorage = localStorage.getItem("raidGameHPValues");
        if (!raidHPValuesStorage) {
            localStorage.setItem("raidGameHPValues", "true");
        }

        const raidTopographyDisabledStorage = localStorage.getItem("raidGameTopographyDisabled");
        if (!raidTopographyDisabledStorage) {
            localStorage.setItem("raidGameTopographyDisabled", "false");
        }

        const raidShowDodgeButtonStorage = localStorage.getItem("raidGameShowDodgeButton");
        if (!raidShowDodgeButtonStorage) {
            localStorage.setItem("raidGameShowDodgeButton", "false");
        }

        if (customBladeBoostAffectsMovesStorage) {
            setBladeBoostAffectsMoves(customBladeBoostAffectsMovesStorage === "true");
        } else {
            localStorage.setItem("customBladeBoostAffectsMoves", "false");
        }

        setGoldfishArt(localStorage.getItem("goldfishArt") === "true");

        if (showSparkOnClickSimulationStorage) {
            setShowSparkOnClickSimulation(showSparkOnClickSimulationStorage === "true");
        } else {
            localStorage.setItem("showSparkOnClickSimulation", "true");
        }

        if (usePokeboxOnRankingsStorage) {
            setUsePokeboxOnRankings(usePokeboxOnRankingsStorage === "true");
        } else {
            localStorage.setItem("usePokeboxOnRankings", "false");
        }

        if (ignoreCompletionsStorage) {
            setIgnoreCompletions(ignoreCompletionsStorage === "true");
        } else {
            localStorage.setItem("ignoreCompletions", "false");
        }


        if (showCustomPokemonOnRankingsStorage) {
            setShowCustomPokemonOnRankings(showCustomPokemonOnRankingsStorage === "true");
        } else {
            localStorage.setItem("showCustomPokemonOnRankings", "false");
        }

        if (showOnlyCustomPokemonOnRankingsStorage) {
            setShowOnlyCustomPokemonOnRankings(showOnlyCustomPokemonOnRankingsStorage === "true");
        } else {
            localStorage.setItem("showOnlyCustomPokemonOnRankings", "false");
        }

        if (maxOrbBoostStorage) {
            setMaxOrbBoost(maxOrbBoostStorage);
        } else {
            localStorage.setItem("maxOrbBoost", "x1");
        }


        if (customPokemonToRankingsStorage) {
            setCustomPokemonToRankings(customPokemonToRankingsStorage);
        } else {
            localStorage.setItem("customPokemonToRankings", "");
        }

        if (showAllPokemonAsShinyStorage) {
            setShowAllPokemonAsShiny(showAllPokemonAsShinyStorage === "true");
        } else {
            localStorage.setItem("showAllPokemonAsShiny", "false");
        }

        if (showAllGmaxStorage) {
            setShowAllGmax(showAllGmaxStorage === "true");
        } else {
            localStorage.setItem("showAllGmax", "false");
        }

        if (doubleFriendshipBonusStorage) {
            setDoubleFriendshipBonus(doubleFriendshipBonusStorage === "true");
        } else {
            localStorage.setItem("doubleFriendshipBonus", "true");
        }
        if (customBladeBoostAmountStorage) {
            setCustomBladeBoostAmount(parseFloat(customBladeBoostAmountStorage));
        } else {
            localStorage.setItem("customBladeBoostAmount", "0.1");
        }

        if (selfMegaBoostStorage) {
            setSelfMegaBoost(selfMegaBoostStorage === "true");
        } else {
            localStorage.setItem("selfMegaBoost", "false");
        }

        if (showDPSOnSoloRaidStorage) {
            setShowDPSOnSoloRaid(showDPSOnSoloRaidStorage === "true");
        } else {
            localStorage.setItem("showDPSOnSoloRaid", "false");
        }

        if (showHPOnSoloRaidStorage) {
            setShowHPOnSoloRaid(showHPOnSoloRaidStorage === "true");
        } else {
            localStorage.setItem("showHPOnSoloRaid", "false");
        }

        if (freezeRejoinStorage) {
            setFreezeRejoin(freezeRejoinStorage === "true");
        } else {
            localStorage.setItem("freezeRejoin", "true");
        }

        if (showIDsStorage) {
            setShowIDs(showIDsStorage === "true");
        } else {
            localStorage.setItem("showIDs", "false");
        }

        if (addAllGmaxesToGeneralRankingsStorage) {
            setAddAllGmaxesToGeneralRankings(addAllGmaxesToGeneralRankingsStorage === "true");
        } else {
            localStorage.setItem("addAllGmaxesToGeneralRankings", "false");
        }

        if (simplifyCalculationTextStorage) {
            setSimplifyCalculationText(simplifyCalculationTextStorage === "true");
        } else {
            localStorage.setItem("simplifyCalculationText", "false");
        }

        if (customChargedMoveChanceStorage) {
            setCustomChargedMoveChance(customChargedMoveChanceStorage === "true");
        } else {
            localStorage.setItem("customChargedMoveChance", "false");
        }

        if (gemlessStorage) {
            setGemless(gemlessStorage === "true");
        } else {
            localStorage.setItem("gemless", "false");
        }

        if (slowerSwapsStorage) {
            setSlowerSwaps(slowerSwapsStorage === "true");
        } else {
            localStorage.setItem("slowerSwaps", "false");
        }

        async function fetchAllPokemon() {
            const response = await PoGoAPI.getAllPokemonPB();
            setAllPokemon(response);
            setAllPokemonOptionLoaded(true);
        }

        fetchAllPokemon();
    }, []);

    let ChangeBladeBoost = (option: string) => {
        const value = parseFloat(option);
        setCustomBladeBoostAmount(value);
    }

    let ChangeShowAllPokemonAsShiny = (option: boolean) => {
        setShowAllPokemonAsShiny(option);
    }

    let ChangeDoubleFriendshipBonus = (option: boolean) => {
        setDoubleFriendshipBonus(option);
    }

    let ChangeShowAllGmax = (option: boolean) => {
        setShowAllGmax(option);
    }

    let ChangeShowCustomPokemonOnRankings = (option: boolean) => {
        setShowCustomPokemonOnRankings(option);
    }

    let ChangeShowOnlyCustomPokemonOnRankings = (option: boolean) => {
        setShowOnlyCustomPokemonOnRankings(option);
    }

    let ChangeCustomPokemonToRankings = (option: string) => {
        setCustomPokemonToRankings(option);
    }

    let ChangeOrbBoost = (option: string) => {
        setMaxOrbBoost(option);
    }

    const ExportConfigs = () => {
        const localStorageBackup = localStorage;
        if (ignoreCompletions) {
            localStorageBackup.removeItem("limitedChallengeCompletions");
        }

        const blob = new Blob([JSON.stringify(localStorageBackup, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `config_backup.json`;
        a.click();
        URL.revokeObjectURL(url);
    }

    const ImportConfigs = async () => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = ".json";
        
        input.onchange = async (e) => {
            const file = (e.target as HTMLInputElement).files?.[0];
            if (!file) return;

            const reader = new FileReader();
            const pastCompletions = localStorage.getItem("limitedChallengeCompletions");
            reader.onload = async (event) => {
                const data = JSON.parse((event.target as FileReader).result as string);
                localStorage.clear();
                Object.entries(data).forEach(([key, value]) => {
                    if (value instanceof Object) {
                        localStorage.setItem(key, JSON.stringify(value));
                    } else {
                        localStorage.setItem(key, value as string);
                    }
                });
                if (pastCompletions) {
                    const newCompletions = localStorage.getItem("limitedChallengeCompletions");
                    if (newCompletions && !ignoreCompletions) {
                        const pastCompletionsObj = JSON.parse(pastCompletions);
                        const newCompletionsObj = JSON.parse(newCompletions);
                        console.log(pastCompletionsObj);
                        console.log(newCompletionsObj);
                        let mergedCompletions: any = [...pastCompletionsObj];
                        newCompletionsObj.forEach((newCompletion: any) => {
                            const existingCompletion = mergedCompletions.find((pastCompletion: any) => pastCompletion.challengeId === newCompletion.challengeId);
                            if (existingCompletion) {
                                if (new Date(newCompletion.completionDate) < new Date(existingCompletion.completionDate)) {
                                    existingCompletion.completionDate = newCompletion.completionDate;
                                }
                            } else {
                                mergedCompletions.push(newCompletion);
                            }
                        });
                        console.log(mergedCompletions);
                        localStorage.setItem("limitedChallengeCompletions", JSON.stringify(mergedCompletions));
                    } else {
                        localStorage.setItem("limitedChallengeCompletions", pastCompletions);
                    }
                }
                window.alert("Configs imported! The page will now reload to apply the new configs.");
                window.location.reload();
            }
            reader.readAsText(file);
        }
        input.click();
    }
    

    let ApplyChanges = () => {
        localStorage.setItem("doubleFriendshipBonus", doubleFriendshipBonus.toString());
        localStorage.setItem("customBladeBoostAmount", customBladeBoostAmount.toString());
        localStorage.setItem("showAllPokemonAsShiny", showAllPokemonAsShiny.toString());
        localStorage.setItem("showAllGmax", showAllGmax.toString());
        localStorage.setItem("customChargedMoveChance", customChargedMoveChance.toString());
        localStorage.setItem("customPokemonToRankings", customPokemonToRankings);
        localStorage.setItem("gemless", gemless.toString());
        localStorage.setItem("showCustomPokemonOnRankings", showCustomPokemonOnRankings.toString());
        localStorage.setItem("showOnlyCustomPokemonOnRankings", showOnlyCustomPokemonOnRankings.toString());
        localStorage.setItem("selfMegaBoost", selfMegaBoost.toString());
        localStorage.setItem("slowerSwaps", slowerSwaps.toString());
        localStorage.setItem("showDPSOnSoloRaid", showDPSOnSoloRaid.toString());
        localStorage.setItem("showHPOnSoloRaid", showHPOnSoloRaid.toString());
        localStorage.setItem("freezeRejoin", freezeRejoin.toString());
        localStorage.setItem("showIDs", showIDs.toString());
        localStorage.setItem("addAllGmaxesToGeneralRankings", addAllGmaxesToGeneralRankings.toString());
        localStorage.setItem("simplifyCalculationText", simplifyCalculationText.toString());
        saveOwner(pokeboxID);
        localStorage.setItem("usePokeboxOnRankings", usePokeboxOnRankings.toString());
        localStorage.setItem("maxOrbBoost", maxOrbBoost);
        localStorage.setItem("customBladeBoostAffectsMoves", bladeBoostAffectsMoves.toString());
        localStorage.setItem("showSparkOnClickSimulation", showSparkOnClickSimulation.toString());
        localStorage.setItem("goldfishArt", goldfishArt.toString());
        localStorage.setItem("ignoreCompletions", ignoreCompletions.toString());

        localStorage.setItem("keybinds", JSON.stringify({
            fastAttack: fastAttackKey,
            chargedAttack1: chargedAttack1Key,
            chargedAttack2: chargedAttack2Key,
            restart: restartKey,
            dodgeRight: dodgeRightKey,
            dodgeLeft: dodgeLeftKey,
            relobby: relobbyKey,
            pause: pauseKey,
            openBattlePartyMenu: openBattlePartyMenuKey,
            swapPokemonSlot1: swapPokemonSlot1Key,
            swapPokemonSlot2: swapPokemonSlot2Key,
            swapPokemonSlot3: swapPokemonSlot3Key,
            swapPokemonSlot4: swapPokemonSlot4Key,
            swapPokemonSlot5: swapPokemonSlot5Key,
            swapPokemonSlot6: swapPokemonSlot6Key,
        }));

        // reload page
        window.location.reload();
    }

    let DefaultChanges = () => {
        const limitedChallengeCompletions = localStorage.getItem("limitedChallengeCompletions");

        setDoubleFriendshipBonus(true);
        setCustomBladeBoostAmount(0.1);
        setShowAllPokemonAsShiny(false);
        setShowAllGmax(false);
        setCustomPokemonToRankings("");
        setShowCustomPokemonOnRankings(false);
        setShowOnlyCustomPokemonOnRankings(false);
        setGemless(false);
        setSelfMegaBoost(false);
        setShowDPSOnSoloRaid(false);
        setShowHPOnSoloRaid(false);
        setFreezeRejoin(true);
        setShowIDs(false);
        setAddAllGmaxesToGeneralRankings(false);
        setSimplifyCalculationText(false);
        setCustomChargedMoveChance(false);
        setSlowerSwaps(false);
        setPokeboxID("");
        setUsePokeboxOnRankings(false);
        setMaxOrbBoost("x1");
        setBladeBoostAffectsMoves(false);
        setShowSparkOnClickSimulation(true);
        setIgnoreCompletions(false);
        localStorage.setItem("ignoreCompletions", "false");
        localStorage.setItem("doubleFriendshipBonus", "true");
        localStorage.setItem("customBladeBoostAmount", "0.1");
        localStorage.setItem("showAllPokemonAsShiny", "false");
        localStorage.setItem("showAllGmax", "false");
        localStorage.setItem("customPokemonToRankings", "");
        localStorage.setItem("showCustomPokemonOnRankings", "false");
        localStorage.setItem("showOnlyCustomPokemonOnRankings", "false");
        localStorage.setItem("selfMegaBoost", "false");
        localStorage.setItem("showDPSOnSoloRaid", "false");
        localStorage.setItem("showHPOnSoloRaid", "false");
        localStorage.setItem("freezeRejoin", "true");
        localStorage.setItem("showIDs", "false");
        localStorage.setItem("customChargedMoveChance", "false");
        localStorage.removeItem("moveOverrides");
        localStorage.removeItem("customMegaMoveOverrides");
        localStorage.removeItem("customMoveOverrides");
        localStorage.removeItem("newMoveOverrides");
        localStorage.setItem("addAllGmaxesToGeneralRankings", "false");
        localStorage.setItem("simplifyCalculationText", "false");
        localStorage.setItem("gemless", "false");
        localStorage.setItem("slowerSwaps", "false");
        saveOwner("");
        localStorage.setItem("usePokeboxOnRankings", "false");
        localStorage.setItem("maxOrbBoost", "x1");
        localStorage.setItem("customBladeBoostAffectsMoves", "false");
        localStorage.setItem("showSparkOnClickSimulation", "true");
        localStorage.setItem("goldfishArt", "false");
        localStorage.setItem("keybinds", JSON.stringify({
            fastAttack: "W",
            chargedAttack1: "Q",
            chargedAttack2: "E",
            restart: "F",
            dodgeRight: "D",
            dodgeLeft: "A",
            relobby: "R",
            pause: "T",
            openBattlePartyMenu: "SPACE",
            swapPokemonSlot1: "U",
            swapPokemonSlot2: "I",
            swapPokemonSlot3: "O",
            swapPokemonSlot4: "J",
            swapPokemonSlot5: "K",
            swapPokemonSlot6: "L",
        }));
        if (limitedChallengeCompletions !== null) {
            localStorage.setItem("limitedChallengeCompletions", limitedChallengeCompletions);
        }
        // reload page
        window.location.reload();
    }

    const recordKeybind = (key: string) => {
        if (recordingKeybind[0]) {
            key = key.toUpperCase();
            const keybinds = localStorage.getItem("keybinds");
            if (keybinds) {
                const keybindsObj = JSON.parse(keybinds);
                    if (keybindsObj.fastAttack === key && recordingKeybind[1] !== "fastAttack" ||
                        keybindsObj.chargedAttack1 === key && recordingKeybind[1] !== "chargedAttack1" ||
                        keybindsObj.chargedAttack2 === key && recordingKeybind[1] !== "chargedAttack2" ||
                        keybindsObj.restart === key && recordingKeybind[1] !== "restart" ||
                        keybindsObj.dodgeRight === key && recordingKeybind[1] !== "dodgeRight" ||
                        keybindsObj.dodgeLeft === key && recordingKeybind[1] !== "dodgeLeft" ||
                        keybindsObj.relobby === key && recordingKeybind[1] !== "relobby" ||
                        keybindsObj.pause === key && recordingKeybind[1] !== "pause" ||
                        keybindsObj.openBattlePartyMenu === key && recordingKeybind[1] !== "openBattlePartyMenu" ||
                        keybindsObj.swapPokemonSlot1 === key && recordingKeybind[1] !== "swapPokemonSlot1" ||
                        keybindsObj.swapPokemonSlot2 === key && recordingKeybind[1] !== "swapPokemonSlot2" ||
                        keybindsObj.swapPokemonSlot3 === key && recordingKeybind[1] !== "swapPokemonSlot3" ||
                        keybindsObj.swapPokemonSlot4 === key && recordingKeybind[1] !== "swapPokemonSlot4" ||
                        keybindsObj.swapPokemonSlot5 === key && recordingKeybind[1] !== "swapPokemonSlot5" ||
                        keybindsObj.swapPokemonSlot6 === key && recordingKeybind[1] !== "swapPokemonSlot6"
                    ) {
                        alert("This key is already assigned to another action. Please choose a different key.");
                        setRecordingKeybind([false, null, null]);
                        return;
                    }
                keybindsObj[recordingKeybind[1]] = key;
                localStorage.setItem("keybinds", JSON.stringify(keybindsObj));
                recordingKeybind[2](key == " " ? "SPACE" : key);
            }
            setRecordingKeybind([false, null, null]);
        }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
        if (recordingKeybind[0]) {
            event.preventDefault();
            recordKeybind(event.key);
        }
    };

    useEffect(() => {
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [recordingKeybind]);

    let SendBugReport = async () => {
        try {
            const res = await fetch("/api/bugreport", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    doubleFriendshipBonus,
                    customBladeBoostAmount,
                    showAllPokemonAsShiny,
                    showAllGmax,
                    customPokemonToRankings,
                    showCustomPokemonOnRankings,
                    showOnlyCustomPokemonOnRankings,
                    selfMegaBoost,
                    showDPSOnSoloRaid,
                    showHPOnSoloRaid,
                    freezeRejoin,
                    showIDs,
                    customChargedMoveChance,
                    moveOverrides: localStorage.getItem("moveOverrides") || {},
                    customMoveOverrides: localStorage.getItem("customMoveOverrides") || {},
                    customMegaMoveOverrides: localStorage.getItem("customMegaMoveOverrides") || {},
                    newMoveOverrides: localStorage.getItem("newMoveOverrides") || {},
                    addAllGmaxesToGeneralRankings,
                    simplifyCalculationText,
                    gemless,
                    slowerSwaps,
                    pokeboxId: pokeboxID,
                    bugMessage: bugMessage,
                })

            });

            if (!res.ok) {
                const errorData = await res.json();
                console.error("Error sending bug report:", errorData);
                alert("Error sending bug report: " + (errorData.error || "Unknown error"));
                return;
            }

            const data = await res.json();
            setBugMessage("");
            alert("Bug report sent successfully! Thank you for your feedback. You can use 'Set to Default' to reset settings after sending the report; challenge completions are preserved.");
            
        } catch (error) {
            console.error("Error sending bug report:", error);
            alert("Error sending bug report: " + (error instanceof Error ? error.message : "Unknown error"));
        }

    }
   
    return (
        <NavigationMenu className="w-full max-w-full px-2 sm:px-0">
            <NavigationMenuList className="bg-black text-white border-b-2 border-white border-opacity-10 rounded-lg flex flex-wrap justify-center sm:flex-nowrap sm:justify-between items-center gap-x-1 gap-y-0 mb-4 px-1 sm:px-0 w-full sm:w-auto">
                <NavigationMenuItem className="flex items-center justify-center px-1 py-2 sm:p-2 allign-center">
                    <NavigationMenuLink asChild>
                        <Link href="/pokemon-go-damage-calculator" className="text-xs">Menu</Link>
                    </NavigationMenuLink>
                </NavigationMenuItem>
                <NavigationMenuItem className="flex items-center justify-center px-1 py-2 sm:p-2 allign-center">
                    <NavigationMenuLink asChild>
                        <Link href={`/`} className="text-xs">Raids</Link>
                    </NavigationMenuLink>
                </NavigationMenuItem>
                <NavigationMenuItem className="flex items-center justify-center px-1 py-2 sm:p-2 allign-center">
                    <NavigationMenuLink asChild>
                        <Link href={`/dynamax`} className="text-xs">Max Battles</Link>
                    </NavigationMenuLink>
                </NavigationMenuItem>
                <NavigationMenuItem className="flex items-center justify-center px-1 py-2 sm:p-2 allign-center">
                    <NavigationMenuLink asChild>
                        <Link href="/dynamax/rankings/types" className="text-xs">Max Ranking By Types</Link>
                    </NavigationMenuLink>
                </NavigationMenuItem>
                <NavigationMenuItem className="flex items-center justify-center px-1 py-2 sm:p-2 allign-center">
                    <NavigationMenuLink asChild>
                        <Link href="/whatsnew" className="text-xs">Updates</Link>
                    </NavigationMenuLink>
                </NavigationMenuItem>
                <Sheet open={isConfigOpen}>
                    <SheetTrigger onClick={() => setIsConfigOpen(!isConfigOpen)} className="text-xs p-2">Config</SheetTrigger>
                    
                        <SheetContent onInteractOutside={event => event.preventDefault()} className="h-full w-full bg-black text-white border-b-2 border-white border-opacity-10 rounded-lg p-6">
                        
                        <div className="w-full">
                            <SheetHeader>
                            <SheetTitle>Configuration</SheetTitle>
                            
                            </SheetHeader>
                            
                        </div>
                        <ScrollArea className="h-[70vh]">
                        <div className="flex flex-col gap-4 mt-4 w-full">
                            <SheetDescription className="text-xs text-muted-foreground mt-2">
                                Here you can configure some settings for your calculator, such as double friendship bonus, custom AE boosts from Max Finale and more. These settings will be saved in your local storage, so they will be applied every time you use the calculator. Please note that these settings are not saved in the URL, so if you share a link with someone else, they won't see the same settings as you.
                            </SheetDescription>
                            <SheetDescription className="text-xs text-muted-foreground ">
                                Setting to default will reset all settings to their default values, including custom move data added through the Editor, while preserving limited challenge completions. Applying changes will save the current settings.
                            </SheetDescription>
                            <SheetFooter>
                                <SheetClose className="mt-4 w-full py-2 text-white bg-green-500 rounded-lg" onClick={ApplyChanges}>Apply Changes</SheetClose>
                                <SheetClose className="mt-4 w-full py-2 text-white bg-red-500 rounded-lg" onClick={DefaultChanges}>Set to Default</SheetClose>
                                <SheetClose className="mt-4 w-full py-2 text-white bg-gray-500 rounded-lg" onClick={() => setIsConfigOpen(false)}>Close</SheetClose>
                            </SheetFooter>
                            <SheetDescription className="text-xs text-muted-foreground ">
                                You can also import and export your configs to share them with other devices or to backup your configs. Importing configs will overwrite your current configs, while exporting configs will save your current configs to a file.
                            </SheetDescription>
                            <SheetDescription className="text-xs font-bold text-muted-foreground ">
                                Importing and exporting will affect your challenge completions. Instead of replacing them, they will merge with your current challenge completions, unless you choose to ignore them on the import/export. Think of it like a profile system, but locally stored on your device.
                            </SheetDescription>
                            <SheetFooter>
                                <SheetClose className="mt-4 w-full py-2 text-white bg-green-500 rounded-lg" onClick={ImportConfigs}>Import Storage</SheetClose>
                                <SheetClose className="mt-4 w-full py-2 text-white bg-red-500 rounded-lg" onClick={ExportConfigs}>Export Storage</SheetClose>
                            </SheetFooter>
                            <div className="flex items-center space-x-2">
                                <input checked={ignoreCompletions} onChange={(e) => setIgnoreCompletions(e.target.checked)} type="checkbox" id="ignoreCompletions" className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2" />
                                <p className="text-xs text-muted-foreground">
                                    Ignore challenge completions when importing/exporting.
                                </p>
                            </div>
                            <Separator className="bg-white bg-opacity-10" />
                            <SheetTitle>Pokebox</SheetTitle>
                            <div className="flex flex-col w-full">
                                <label className="text-sm mb-2">Set up Pokebox</label>
                                <div className="flex items-center space-x-2">
                                    <input type="text" value={pokeboxID || ""} onChange={(e) => setPokeboxID(e.target.value)} id="pokeboxId" className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded focus:ring-primary focus:border-primary block w-full p-2.5" placeholder="Pokebattler ID or Username" />
                                </div>
                                <p className="text-xs text-muted-foreground mt-2">
                                    Allows you to import your Pokémon data directly from Pokebattler' Pokebox. Be sure to input your Pokebattler ID or username to be able to use this feature.
                                </p>
                                <p className="text-xs text-muted-foreground mt-2">
                                    You can also <a href="https://pokebattler.com/user/subscription?promo=POKECHESPIN20" target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">subscribe to Pokebattler</a> to unlock additional Pokebox slots and support the development of PokéChespin with a 20% discount on your first month!
                                </p>
                            </div>
                            <div className="flex flex-col w-full">
                                <label className="text-sm">Exclusively show Pokebox on Rankings</label>
                                <div className="flex items-center space-x-2">
                                    <input checked={usePokeboxOnRankings} onChange={(e) => setUsePokeboxOnRankings(e.target.checked)} type="checkbox" id="usePokeboxOnRankings" className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2" />
                                    <p className="text-xs text-muted-foreground">
                                        Only displays your Pokebox on all Rankings pages. This will override any custom Pokémon added through the textarea below.
                                    </p>
                                </div>
                            </div>
                            <Separator className="bg-white bg-opacity-10" />
                            <SheetTitle>Multipliers</SheetTitle>
                            <div className="flex flex-col w-full">
                                <label className="text-sm">Double Friendship Bonus</label>
                                <div className="flex items-center space-x-2">
                                    <input checked={doubleFriendshipBonus} onChange={(e) => ChangeDoubleFriendshipBonus(e.target.checked)} type="checkbox" id="doubleFriendshipBonus" className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2" />
                                    <p className="text-xs text-muted-foreground">
                                        Activates x2 Friendship Bonus for all Pokémon.
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-col w-full">
                                <label htmlFor="customBladeBoostAmount" className="text-sm">Custom AE Boost Amount (Blade and Bash)</label>
                                <select value={customBladeBoostAmount} onChange={(e) => ChangeBladeBoost(e.target.value)} id="customBladeBoostAmount" className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded focus:ring-primary focus:border-primary block w-full p-2.5">
                                    <option value="0.1">x1.1 / x1.05 (Base)</option>
                                    <option value="0.2">x1.2 / x1.1</option>
                                    <option value="0.3">x1.3 / x1.15</option>
                                    <option value="0.4">x1.4 / x1.2</option>
                                    <option value="0.5">x1.5 / x1.25</option>
                                </select>
                                <SheetDescription className="text-xs text-muted-foreground mt-2">
                                    The first value (++) will be used on Raids, while the second value (+) will be used on Max Battles.
                                </SheetDescription>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Custom AE Boost affects respective moves.</label>
                                <div className="flex items-center space-x-2">
                                    <input checked={bladeBoostAffectsMoves} onChange={(e) => setBladeBoostAffectsMoves(e.target.checked)} type="checkbox" id="bladeBoostAffectsMoves" className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2" />
                                    <p className="text-xs text-muted-foreground">
                                        Makes the Custom AE Boost affect their respective moves (Zacian's Behemoth Blade and Zamazenta's Behemoth Bash).
                                    </p>
                                </div>
                            </div>  
                            <div className="flex flex-col w-full">
                                <label htmlFor="maxOrbBoost" className="text-sm">Max Orb Multiplier</label>
                                <select value={maxOrbBoost} onChange={(e) => setMaxOrbBoost(e.target.value)} id="maxOrbBoost" className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded focus:ring-primary focus:border-primary block w-full p-2.5">
                                    <option value="x1">x1 (Base)</option>
                                    <option value="x2">x2</option>
                                </select>
                                <SheetDescription className="text-xs text-muted-foreground mt-2">
                                    Add a multiplier to the amount of Max Energy gained from Max Orbs on Max Battles. x1 is 10 Max Energy.
                                </SheetDescription>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Self Mega Boost</label>
                                <div className="flex items-center space-x-2">
                                    <input checked={selfMegaBoost} onChange={(e) => setSelfMegaBoost(e.target.checked)} type="checkbox" id="selfMegaBoost" className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2" />
                                    <p className="text-xs text-muted-foreground">
                                        Applies Mega Boost to your own Pokémon, making it not needed to have more than 2 players to activate.
                                    </p>
                                </div>
                            </div>  
                            
                            <Separator className="bg-white bg-opacity-10" />
                            <SheetTitle>Rankings</SheetTitle>
                            <div className="flex flex-col w-full">
                                <label className="text-sm">Show unreleased Gigantamax Pokémon</label>
                                <div className="flex items-center space-x-2">
                                    <input checked={showAllGmax} onChange={(e) => ChangeShowAllGmax(e.target.checked)} type="checkbox" id="showAllGmax" className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2" />
                                    <p className="text-xs text-muted-foreground">
                                        Show all unreleased Gigantamax Pokémon on Max Rankings (Attackers)
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-col w-full">
                                <label className="text-sm">Include unreleased Gigantamax Pokémon on General Ranking Calculations</label>
                                <div className="flex items-center space-x-2">
                                    <input checked={addAllGmaxesToGeneralRankings} onChange={(e) => setAddAllGmaxesToGeneralRankings(e.target.checked)} type="checkbox" id="includeUnreleasedGmax" className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2" />
                                    <p className="text-xs text-muted-foreground">
                                        Calculations will take into account every existing Gigantamax Pokémon, released or not, making all Attacker and Tank rankings vary greatly.
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-col w-full">
                                <label className="text-sm">Show Custom Pokémon on Max Rankings</label>
                                <div className="flex items-center space-x-2">
                                    <input checked={showCustomPokemonOnRankings} onChange={(e) => ChangeShowCustomPokemonOnRankings(e.target.checked)} type="checkbox" id="showAllGmax" className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2" />
                                    <p className="text-xs text-muted-foreground">
                                        Show all custom Pokémon added through the textarea below on Max Rankings.
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-col w-full">
                                <label className="text-sm">Add Custom Pokémon to Max Rankings</label>
                                <div className="flex items-center space-x-2">
                                    <textarea value={customPokemonToRankings} onChange={(e) => ChangeCustomPokemonToRankings(e.target.value)} id="customPokemonToRankings" className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded focus:ring-primary focus:border-primary block w-full p-2.5" placeholder="BULBASAUR IVYSAUR VENUSAUR_GIGANTAMAX RAYQUAZA_MEGA KYUREM_BLACK_FORM" />
                                </div>
                                <p className="text-xs text-muted-foreground mt-2">
                                    Write any Pokémon ID separated by spaces to add them to the Max Rankings. If an ID is invalid, it will be ignored.
                                </p>
                            </div>
                            <div className="flex flex-col w-full">
                                <label className="text-sm">Show Custom Pokémon only.</label>
                                <div className="flex items-center space-x-2">
                                    <input checked={showOnlyCustomPokemonOnRankings} onChange={(e) => ChangeShowOnlyCustomPokemonOnRankings(e.target.checked)} type="checkbox" id="showAllGmax" className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2" />
                                    <p className="text-xs text-muted-foreground">
                                        Show all custom Pokémon added through the textarea below on Max Rankings. Only the custom Pokémon will be shown, unreleased Gigantamax Pokémon and all other Pokémon will be hidden.
                                    </p>
                                </div>
                            </div>
                            {allPokemonOptionLoaded && (
                            <div className="flex flex-col w-full">
                                <label className="text-sm">Import ALL Pokémon</label>
                                <div className="flex items-center space-x-2">
                                    <div className="flex items-center space-x-2 mx-2">
                                        <Button className="w-full mx-2 text-xs bg-green-500 p-2 rounded-lg" onClick={() => {setTimeout(() => {ChangeCustomPokemonToRankings(PoGoAPI.getAllPokemonPB_ID(allPokemon, true))}, 1)}}>Import</Button>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground mb-2">
                                        Import all existing Pokémon from the PokéBattler API to be shown on Max Rankings. This option excludes Megaevolutions and Shadow Forms.
                                    </p>
                                    <p className="text-xs text-muted-foreground mb-2">
                                        This option overwrites your Custom Pokémon list with <span className="font-bold text-white">+1000 Pokémon</span>. This option WILL make every ranking page load much slower, so use this option at your own risk. 
                                    </p>
                                    </div>
                                </div>
                            </div>
                                )}
                            <Separator className="bg-white bg-opacity-10" />
                            <SheetTitle>Behavior</SheetTitle>
                            <div className="flex flex-col ">
                                <label className="text-sm">Rejoin freeze bug</label>
                                <div className="flex items-center space-x-2">
                                    <input checked={freezeRejoin} onChange={(e) => setFreezeRejoin(e.target.checked)} type="checkbox" id="freezeRejoin" className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2" />
                                    <p className="text-xs text-muted-foreground">
                                        Enables the 'Rejoin freeze' bug, which makes your Pokémon freeze when rejoining if the boss is casting a move, making you take that damage from the boss. This config is ON by default.
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Customize Charged Move Chance on Solo Raid Simulator</label>
                                <div className="flex items-center space-x-2">
                                    <input checked={customChargedMoveChance} onChange={(e) => setCustomChargedMoveChance(e.target.checked)} type="checkbox" id="customChargedMoveChance" className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2" />
                                    <p className="text-xs text-muted-foreground">
                                        Enables the 'Charged Move Chance' option, which allows you to set a custom chance for the Defender to cast a Charged Move. This config is intended to use under some specific scenarios. Remember the Defender will always roll for a chance of using a Charged Move if it has energy to use it.
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Avoid using Purified Gems against Shadow Bosses on Raid simulations.</label>
                                <div className="flex items-center space-x-2">
                                    <input checked={gemless} onChange={(e) => setGemless(e.target.checked)} type="checkbox" id="gemless" className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2" />
                                    <p className="text-xs text-muted-foreground">
                                        Prevents the use of Purified Gems against Shadow Bosses during Raid simulations.
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Slower Swaps on Solo Raid Player</label>
                                <div className="flex items-center space-x-2">
                                    <input checked={slowerSwaps} onChange={(e) => setSlowerSwaps(e.target.checked)} type="checkbox" id="slowerSwaps" className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2" />
                                    <p className="text-xs text-muted-foreground">
                                        Swapping your Pokémon lasts for 1s instead of 0.5s. This option tries to replicate slight lag that can happen during an in-game raid.
                                    </p>
                                </div>
                            </div>

                            <Separator className="bg-white bg-opacity-10" />
                            <SheetTitle>Realtime Simulator Keybinds</SheetTitle>
                            <div className="flex flex-col ">
                                <label className="text-sm">Fast Attack</label>
                                <div className="flex items-center space-x-2">
                                    <Button onClick={() => setRecordingKeybind([true, "fastAttack", setFastAttackKey])} className="bg-blue-500 text-white p-2 rounded-lg">
                                        {recordingKeybind[0] && recordingKeybind[1] === "fastAttack" ? "Press a key..." : "Start Recording"}
                                    </Button>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                        Default: "W"
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Current: {fastAttackKey}
                                    </p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Charged Attack 1</label>
                                <div className="flex items-center space-x-2">
                                    <Button onClick={() => setRecordingKeybind([true, "chargedAttack1", setChargedAttack1Key])} className="bg-blue-500 text-white p-2 rounded-lg">
                                        {recordingKeybind[0] && recordingKeybind[1] === "chargedAttack1" ? "Press a key..." : "Start Recording"}
                                    </Button>
                                    <div>
                                    <p className="text-xs text-muted-foreground">
                                        Default: "Q"
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Current: {chargedAttack1Key}
                                    </p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Charged Attack 2</label>
                                <div className="flex items-center space-x-2">
                                    <Button onClick={() => setRecordingKeybind([true, "chargedAttack2", setChargedAttack2Key])} className="bg-blue-500 text-white p-2 rounded-lg">
                                        {recordingKeybind[0] && recordingKeybind[1] === "chargedAttack2" ? "Press a key..." : "Start Recording"}
                                    </Button>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                        Default: "E"
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Current: {chargedAttack2Key}
                                    </p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Dodge Right</label>
                                <div className="flex items-center space-x-2">
                                    <Button onClick={() => setRecordingKeybind([true, "dodgeRight", setDodgeRightKey])} className="bg-blue-500 text-white p-2 rounded-lg">
                                        {recordingKeybind[0] && recordingKeybind[1] === "dodgeRight" ? "Press a key..." : "Start Recording"}
                                    </Button>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                        Default: "D"
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Current: {dodgeRightKey}
                                    </p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Dodge Left</label>
                                <div className="flex items-center space-x-2">
                                    <Button onClick={() => setRecordingKeybind([true, "dodgeLeft", setDodgeLeftKey])} className="bg-blue-500 text-white p-2 rounded-lg">
                                        {recordingKeybind[0] && recordingKeybind[1] === "dodgeLeft" ? "Press a key..." : "Start Recording"}
                                    </Button>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                        Default: "A"
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Current: {dodgeLeftKey}
                                    </p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Relobby</label>
                                <div className="flex items-center space-x-2">
                                    <Button onClick={() => setRecordingKeybind([true, "relobby", setRelobbyKey])} className="bg-blue-500 text-white p-2 rounded-lg">
                                        {recordingKeybind[0] && recordingKeybind[1] === "relobby" ? "Press a key..." : "Start Recording"}
                                    </Button>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                        Default: "R"
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Current: {relobbyKey}
                                    </p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Pause</label>
                                <div className="flex items-center space-x-2">
                                    <Button onClick={() => setRecordingKeybind([true, "pause", setPauseKey])} className="bg-blue-500 text-white p-2 rounded-lg">
                                        {recordingKeybind[0] && recordingKeybind[1] === "pause" ? "Press a key..." : "Start Recording"}
                                    </Button>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                        Default: "T"
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Current: {pauseKey}
                                    </p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Restart</label>
                                <div className="flex items-center space-x-2">
                                    <Button onClick={() => setRecordingKeybind([true, "restart", setRestartKey])} className="bg-blue-500 text-white p-2 rounded-lg">
                                        {recordingKeybind[0] && recordingKeybind[1] === "restart" ? "Press a key..." : "Start Recording"}
                                    </Button>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                        Default: "F"
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Current: {restartKey}
                                    </p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Open Battle Party Menu</label>
                                <div className="flex items-center space-x-2">
                                    <Button onClick={() => setRecordingKeybind([true, "openBattlePartyMenu", setOpenBattlePartyMenuKey])} className="bg-blue-500 text-white p-2 rounded-lg">
                                        {recordingKeybind[0] && recordingKeybind[1] === "openBattlePartyMenu" ? "Press a key..." : "Start Recording"}
                                    </Button>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                        Default: "SPACE"
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Current: {openBattlePartyMenuKey}
                                    </p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Swap Pokémon (Slot 1)</label>
                                <div className="flex items-center space-x-2">
                                    <Button onClick={() => setRecordingKeybind([true, "swapPokemonSlot1", setSwapPokemonSlot1Key])} className="bg-blue-500 text-white p-2 rounded-lg">
                                        {recordingKeybind[0] && recordingKeybind[1] === "swapPokemonSlot1" ? "Press a key..." : "Start Recording"}
                                    </Button>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                        Default: "U"
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Current: {swapPokemonSlot1Key}
                                    </p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Swap Pokémon (Slot 2)</label>
                                <div className="flex items-center space-x-2">
                                    <Button onClick={() => setRecordingKeybind([true, "swapPokemonSlot2", setSwapPokemonSlot2Key])} className="bg-blue-500 text-white p-2 rounded-lg">
                                        {recordingKeybind[0] && recordingKeybind[1] === "swapPokemonSlot2" ? "Press a key..." : "Start Recording"}
                                    </Button>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                        Default: "I"
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Current: {swapPokemonSlot2Key}
                                    </p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Swap Pokémon (Slot 3)</label>
                                <div className="flex items-center space-x-2">
                                    <Button onClick={() => setRecordingKeybind([true, "swapPokemonSlot3", setSwapPokemonSlot3Key])} className="bg-blue-500 text-white p-2 rounded-lg">
                                        {recordingKeybind[0] && recordingKeybind[1] === "swapPokemonSlot3" ? "Press a key..." : "Start Recording"}
                                    </Button>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                        Default: "O"
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Current: {swapPokemonSlot3Key}
                                    </p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Swap Pokémon (Slot 4)</label>
                                <div className="flex items-center space-x-2">
                                    <Button onClick={() => setRecordingKeybind([true, "swapPokemonSlot4", setSwapPokemonSlot4Key])} className="bg-blue-500 text-white p-2 rounded-lg">
                                        {recordingKeybind[0] && recordingKeybind[1] === "swapPokemonSlot4" ? "Press a key..." : "Start Recording"}
                                    </Button>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                        Default: "J"
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Current: {swapPokemonSlot4Key}
                                    </p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Swap Pokémon (Slot 5)</label>
                                <div className="flex items-center space-x-2">
                                    <Button onClick={() => setRecordingKeybind([true, "swapPokemonSlot5", setSwapPokemonSlot5Key])} className="bg-blue-500 text-white p-2 rounded-lg">
                                        {recordingKeybind[0] && recordingKeybind[1] === "swapPokemonSlot5" ? "Press a key..." : "Start Recording"}
                                    </Button>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                        Default: "K"
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Current: {swapPokemonSlot5Key}
                                    </p>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Swap Pokémon (Slot 6)</label>
                                <div className="flex items-center space-x-2">
                                    <Button onClick={() => setRecordingKeybind([true, "swapPokemonSlot6", setSwapPokemonSlot6Key])} className="bg-blue-500 text-white p-2 rounded-lg">
                                        {recordingKeybind[0] && recordingKeybind[1] === "swapPokemonSlot6" ? "Press a key..." : "Start Recording"}
                                    </Button>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                        Default: "L"
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Current: {swapPokemonSlot6Key}
                                    </p>
                                    </div>
                                </div>
                            </div>



                            <Separator className="bg-white bg-opacity-10" />
                            <SheetTitle>Customization</SheetTitle>
                            <div className="flex flex-col ">
                                <label className="text-sm">Show Sparks on Solo Simulations</label>
                                <div className="flex items-center space-x-2">
                                    <input checked={showSparkOnClickSimulation} onChange={(e) => setShowSparkOnClickSimulation(e.target.checked)} type="checkbox" id="showSparkOnClickSimulation" className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2" />
                                    <p className="text-xs text-muted-foreground">
                                        Shows sparks when clicking on the simulation.
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm" htmlFor="goldfishArt">Hand-drawn Pokémon</label>
                                <div className="flex items-center space-x-2">
                                    <input checked={goldfishArt} onChange={(e) => setGoldfishArt(e.target.checked)} type="checkbox" id="goldfishArt" className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2" />
                                    <p className="text-xs text-muted-foreground">
                                        Shows the art of CaptGoldfish, by way of Pokebattler, for the Pokémon that have it.
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Show all Pokémon as shiny</label>
                                <div className="flex items-center space-x-2">
                                    <input checked={showAllPokemonAsShiny} onChange={(e) => ChangeShowAllPokemonAsShiny(e.target.checked)} type="checkbox" id="showAllPokemonAsShiny" className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2" />
                                    <p className="text-xs text-muted-foreground">
                                        Pokémon have a 100% chance to be shiny instead of 1/4096.
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Show DPS on Solo Raid Simulations</label>
                                <div className="flex items-center space-x-2">
                                    <input checked={showDPSOnSoloRaid} onChange={(e) => setShowDPSOnSoloRaid(e.target.checked)} type="checkbox" id="showDPSOnSoloRaid" className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2" />
                                    <p className="text-xs text-muted-foreground">
                                        Shows how many damage per second you are dealing to the boss on Solo Raid Simulations.
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Show HP values on Solo Raid Simulations</label>
                                <div className="flex items-center space-x-2">
                                    <input checked={showHPOnSoloRaid} onChange={(e) => setShowHPOnSoloRaid(e.target.checked)} type="checkbox" id="showHPOnSoloRaid" className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2" />
                                    <p className="text-xs text-muted-foreground">
                                        Shows the current HP values of the active Pokémon on Solo Raid Simulations.
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Show IDs on Pokémon and Moves</label>
                                <div className="flex items-center space-x-2">
                                    <input checked={showIDs} onChange={(e) => setShowIDs(e.target.checked)} type="checkbox" id="showIDs" className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2" />
                                    <p className="text-xs text-muted-foreground">
                                        Shows the IDs of Pokémon and moves on Pokémon options.
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Simplify Calculation Text</label>
                                <div className="flex items-center space-x-2">
                                    <input checked={simplifyCalculationText} onChange={(e) => setSimplifyCalculationText(e.target.checked)} type="checkbox" id="simplifyCalculationText" className="w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2" />
                                    <p className="text-xs text-muted-foreground">
                                        Simplifies the calculation text shown in the app, only showing the damage values and energy gain.
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Go to PokéChespin Editor</label>
                                <div className="space-x-2">
                                    <p className="text-xs text-muted-foreground mb-2">
                                        Redirects you to PokéChespin Editor, where you will be able to edit moves, Pokémon movesets, and create new moves.
                                    </p>
                                    <div className="flex items-center space-x-2 mx-2">
                                        <SheetClose className="w-full mx-2 text-xs bg-green-500 p-2 rounded-lg" onClick={() => window.location.href = "/editor"}>Go to Editor</SheetClose>
                                    </div>
                                </div>
                            </div>
                            <div className="flex flex-col ">
                                <label className="text-sm">Send bug report</label>
                                <div className="space-x-2">
                                    <p className="text-xs text-muted-foreground mb-2">
                                        Are you having any issues related to configurations? This option will send your current configurations to a database, so we can analyze and fix any issues you may be having. This option will not send any personal information, only your current configurations. It won't clear your local storage; use "Set to Default" to reset settings if needed. Limited challenge completions are preserved.
                                    </p>
                                    <div className="flex items-center my-2">
                                        <input type="text" value={bugMessage} onChange={(e) => setBugMessage(e.target.value)} id="bugMessage" className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded focus:ring-primary focus:border-primary block w-full p-2.5" placeholder="Describe your issue here." />
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <SheetClose className="w-full mx-2 text-xs bg-green-500 p-2 rounded-lg" onClick={SendBugReport}>Send Bug Report</SheetClose>
                                    </div>
                                </div>
                            </div>      
                        </div>
                    </ScrollArea>
                    </SheetContent>
                </Sheet>
                <NavigationMenuItem className="flex items-center justify-center p-1">
                    <button
                        type="button"
                        onClick={toggleDarkMode}
                        className="flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-white transition-colors hover:bg-white/10"
                        aria-label={darkMode ? "Activate light mode" : "Activate dark mode"}
                        title={darkMode ? "Light mode" : "Dark mode"}
                    >
                        {darkMode ? <Sun size={16} /> : <Moon size={16} />}
                    </button>
                </NavigationMenuItem>
            </NavigationMenuList>
        </NavigationMenu>
    );
};

export default Navbar;