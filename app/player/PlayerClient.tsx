"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ImgHTMLAttributes } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/navbar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { EnemyAnimationProgress } from "@/components/enemy-animation-progress";
import { Separator } from "@/components/ui/separator";
import { RaidStatus } from "@/components/RaidStatus";
import Topography from "@/components/Topography";
import { PoGoAPI } from "../../lib/PoGoAPI";
import { ClickSparkWithProps } from "@/components/calculate-button-turn-based-click-spark";
import { Slider } from "@/components/ui/slider";

import { useHotkeys } from "@mantine/hooks";
import { Metadata } from "next";
import { EventData } from "../../lib/EventData";

type PlayerConfig = {
  attackers: any[];
  defender: any;
  quickMoves: any[];
  chargedMoves: any[];
  secondChargedMoves: any[];
  defenderQuickMove: any;
  defenderChargedMove: any;
  attackerStats: number[][];
  defenderStats: number[];
  attackerBonuses: any[][];
  defenderBonuses: any[];
  raidMode: string;
  weather: string;
  advEffect: string;
  relobbyTime: number;
  energyResolveBug: boolean;
  enableSubstitute: boolean;
  useDefaultRaidSettings: boolean;
  types: any;
  allMoves: any;
  allEnglishText: any;
  imageLinks: any;
};

type SpriteWithFallbackProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  src: string;
  fallbackSrc: string;
};

function SpriteWithFallback({ src, fallbackSrc, ...imageProps }: SpriteWithFallbackProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const displayedSrc = failedSrc === src ? fallbackSrc : src;

  return (
    <img
      {...imageProps}
      src={displayedSrc}
      onError={() => {
        if (displayedSrc !== fallbackSrc) {
          setFailedSrc(src);
        }
      }}
    />
  );
}

type PokemonSwapSpriteProps = SpriteWithFallbackProps & {
  swapKey: number;
  className: string;
  spriteClassName: string;
  onDodgeAnimationEnd?: () => void;
};

type PokemonSpriteSnapshot = Pick<SpriteWithFallbackProps, "src" | "fallbackSrc" | "alt" | "style"> & {
  swapKey: number;
};

function PokemonSwapSprite({
  swapKey,
  className,
  spriteClassName,
  onDodgeAnimationEnd,
  src,
  fallbackSrc,
  alt,
  style,
}: PokemonSwapSpriteProps) {
  const currentSprite = { swapKey, src, fallbackSrc, alt, style };
  const lastSprite = useRef<PokemonSpriteSnapshot>(currentSprite);
  const [transition, setTransition] = useState<{
    previous: PokemonSpriteSnapshot;
    transitionId: number;
  } | null>(null);
  const { animationDuration, ...spriteStyle } = style ?? {};

  useLayoutEffect(() => {
    if (lastSprite.current.swapKey !== swapKey) {
      setTransition({ previous: lastSprite.current, transitionId: swapKey });
    }

    lastSprite.current = currentSprite;
  });

  return (
    <div
      className={className}
      style={{ animationDuration }}
      onAnimationEnd={(event) => {
        if (event.animationName === "pokemon-ally-dodge") {
          onDodgeAnimationEnd?.();
        }
      }}
    >
      {transition && (
        <SpriteWithFallback
          key={`previous-${transition.transitionId}`}
          src={transition.previous.src}
          fallbackSrc={transition.previous.fallbackSrc}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={`${spriteClassName} pokemon-swap-out`}
          style={transition.previous.style ? { filter: transition.previous.style.filter } : undefined}
        />
      )}
      <SpriteWithFallback
        key={`current-${swapKey}`}
        src={src}
        fallbackSrc={fallbackSrc}
        alt={alt}
        draggable={false}
        className={`${spriteClassName}${transition ? " pokemon-swap-in" : ""}`}
        style={spriteStyle}
        onAnimationEnd={(event) => {
          if (event.animationName === "pokemon-swap-jump") {
            setTransition((activeTransition) =>
              activeTransition?.transitionId === swapKey ? null : activeTransition
            );
          }
        }}
      />
    </div>
  );
}

const pokemonTypeColors: Record<string, string> = {
  normal: "#919aa1",
  fighting: "#d5425f",
  flying: "#9bb3e1",
  poison: "#b962cf",
  ground: "#d68e5e",
  rock: "#cbbd8d",
  bug: "#99c32f",
  ghost: "#626dbd",
  steel: "#5497a3",
  fire: "#ffa152",
  water: "#5faadd",
  grass: "#5dbe67",
  electric: "#f7da5b",
  psychic: "#fb8684",
  ice: "#7dd2c7",
  dragon: "#0970bb",
  dark: "#656777",
  fairy: "#ffaef0",
};

const getShadowSpriteFilter = (pokemonId: string) =>
  PoGoAPI.isShadow(pokemonId.toUpperCase())
    ? "drop-shadow(0 0 6px rgb(88, 3, 105)) drop-shadow(0 0 12px rgba(109, 6, 193, 0.85))"
    : undefined;

const cloneRaidStatus = (status: RaidStatus): RaidStatus => {
  const data = Object.fromEntries(
    Object.entries(status).filter(([, value]) => typeof value !== "function")
  );

  return Object.assign(
    Object.create(Object.getPrototypeOf(status)),
    structuredClone(data),
  ) as RaidStatus;
};


const raidRemainingRedColorNumList = [30, 25, 20, 15, 10, 5, 4, 3, 2, 1 ,0];

const runPlayerSimulationAction = (
  config: PlayerConfig,
  action: string,
  status: RaidStatus,
) => {
  return PoGoAPI.RealTimeSimulatorAllyTurnRaid(
    config.attackers,
    config.defender,
    config.quickMoves,
    config.chargedMoves,
    config.secondChargedMoves,
    config.defenderQuickMove,
    config.defenderChargedMove,
    config.attackerStats,
    config.attackerBonuses,
    config.defenderBonuses,
    config.raidMode,
    config.weather,
    config.advEffect,
    action,
    cloneRaidStatus(status),
    config.types,
    config.allMoves,
    config.relobbyTime,
    config.energyResolveBug,
    config.useDefaultRaidSettings,
    config.enableSubstitute,
  );
};

export default function PlayerPage() {
  const searchParams = useSearchParams();
  const [config, setConfig] = useState<PlayerConfig | null>(null);
  const [gameStatus, setGameStatus] = useState<RaidStatus | null>(null);
  const [running, setRunning] = useState(false);
  const [hasStartedRaid, setHasStartedRaid] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState(false);
  const [gameStyle, setGameStyle] = useState(false);
  const [showPokemonWindow, setShowPokemonWindow] = useState(false);
  const [renderPokemonWindow, setRenderPokemonWindow] = useState(false);
  const [isPokemonWindowClosing, setIsPokemonWindowClosing] = useState(false);
  const [isAllyDodging, setIsAllyDodging] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isImmersiveFullscreen, setIsImmersiveFullscreen] = useState(false);
  const [useCssFullscreenFallback, setUseCssFullscreenFallback] = useState(false);
  const [fullscreenError, setFullscreenError] = useState<string | null>(null);
  const [topographyDisabled, setTopographyDisabled] = useState(false);
  const [showHPValues, setShowHPValues] = useState(true);
  const [showDPS, setShowDPS] = useState(true);
  const [showDodgeButton, setShowDodgeButton] = useState(true);
  const [showEnemyAnimationProgress, setShowEnemyAnimationProgress] = useState(false);
  const [showHPPopups, setShowHPPopups] = useState(true);

  const [isLegacyChallenge, setIsLegacyChallenge] = useState(false);

  const [multiPostBlocker, setMultiPostBlocker] = useState(false);

  const openPokemonWindow = () => {
    setShowPokemonWindow(true);
    setRenderPokemonWindow(true);
    setIsPokemonWindowClosing(false);
  };
  const closePokemonWindow = () => {
    setShowPokemonWindow(false);
    setIsPokemonWindowClosing(true);
  };

  const [pauseTime, setPauseTime] = useState(0);

  const [showDamageCounterEnemy, setShowDamageCounterEnemy] = useState(true);

  const [eventRef, setEventRef] = useState<string[]>(["","",""]);
  const challengeDetected = useRef(false);

  const [limitedRaidCompletions, setLimitedRaidCompletions] = useState<any[]>([]);
  const [englishText, setEnglishText] = useState<any>(null);

  const [keybinds, setKeybinds] = useState<{
    fastAttack: string;
    chargedAttack1: string;
    chargedAttack2: string;
    dodgeLeft: string;
    dodgeRight: string;
    relobby: string;
    pause: string;
    restart: string;
    openBattlePartyMenu: string;
    swapPokemonSlot1: string;
    swapPokemonSlot2: string;
    swapPokemonSlot3: string;
    swapPokemonSlot4: string;
    swapPokemonSlot5: string;
    swapPokemonSlot6: string;
  } | null>(null);
  const [showKeybinds, setShowKeybinds] = useState(false);

  const [showPokebattlerSprites, setShowPokebattlerSprites] = useState(true);

  const pointerStart = useRef<{ x: number; y: number; target: HTMLElement } | null>(null);
  const suppressSimulatorClick = useRef(false);
  const gameCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    const loadConfig = async () => {
      try {
        const reference = searchParams.get("ref");
        let isChallengeActive = challengeDetected.current || eventRef[0] !== "";
        if (reference) {
          const conditionsCorrect = EventData.EventRefText(reference)[2] == window.location.toString();
          if (conditionsCorrect) {
            challengeDetected.current = true;
            setEventRef(EventData.EventRefText(reference));
            isChallengeActive = true;
            if (new Date() > EventData.EventRefDateLimit(reference)) {
              setIsLegacyChallenge(true);
            }
          }
          const urlSP = new URLSearchParams(window.location.search);
          urlSP.delete("ref");
          PoGoAPI.updateSearchParams(urlSP);
        }

        const pokemonList = await PoGoAPI.getAllPokemonPB();
        const allMoves = await PoGoAPI.getAllMovesPB();
        const allEnglishText = await PoGoAPI.getAllEnglishNamesPB();
        const types = await PoGoAPI.getTypes();
        const imageLinks = await PoGoAPI.getAllPokemonImagesPB();

        PoGoAPI.customMoveFixer(pokemonList, allMoves, isChallengeActive);
        setEnglishText(allEnglishText);

        const numPokemon = Math.max(1, parseInt(searchParams.get("num_pokemon") ?? "1"));
        const raidMode = searchParams.get("raid_mode");
        const defenderId = searchParams.get("defender");

        if (!raidMode || raidMode === "normal" || !defenderId) {
          throw new Error("Missing required raid configuration.");
        }
        
        const defender = PoGoAPI.getPokemonPBByID(defenderId, pokemonList, isChallengeActive)[0];


        let defenderQuickMoveId = searchParams.get("defender_fast_attack");
        let defenderChargedMoveId = searchParams.get("defender_cinematic_attack");
        
        if (!defenderQuickMoveId) {
          let fastMoves = [...defender.quickMoves.filter((move: any) => !defender.eliteQuickMove?.includes(move))];
          defenderQuickMoveId = fastMoves[Math.floor(Math.random() * fastMoves.length)];
        }

        if (!defenderChargedMoveId) {
          let chargedMoves = [...defender.cinematicMoves.filter((move: any) => !defender.eliteCinematicMove?.includes(move))];
          for (let i = chargedMoves.length - 1; i >= 0; i--) {
            const move = chargedMoves[i];
            if (move === "RETURN" || move === "FRUSTRATION" || move === "SACRED_FIRE_PLUS" || move === "SACRED_FIRE_PLUS_PLUS" || move === "AEROBLAST_PLUS" || move === "AEROBLAST_PLUS_PLUS") {
              chargedMoves.splice(i, 1);
            }
          }
          defenderChargedMoveId = chargedMoves[Math.floor(Math.random() * chargedMoves.length)];
        }
        console.log(`Defender Quick Move: ${defenderQuickMoveId}, Defender Charged Move: ${defenderChargedMoveId}`);
        const defenderQuickMove = PoGoAPI.getMovePBByID(defenderQuickMoveId!, allMoves, isChallengeActive);
        const defenderChargedMove = PoGoAPI.getMovePBByID(defenderChargedMoveId!, allMoves, isChallengeActive);

        if (!defender || !defenderQuickMove || !defenderChargedMove) {
          throw new Error("Missing defender Pokémon or moves.");
        }

        const attackers: any[] = [];
        const quickMoves: any[] = [];
        const chargedMoves: any[] = [];
        const secondChargedMoves: any[] = [];
        const attackerStats: number[][] = [];
        const attackerBonuses: any[][] = [];

        for (let i = 1; i <= numPokemon; i++) {
          const attackerId = searchParams.get(`attacker${i}`);
          const quickMoveId = searchParams.get(`attacker_fast_attack${i}`);
          const chargedMoveId = searchParams.get(`attacker_cinematic_attack${i}`);
          const secondChargedMoveId = searchParams.get(`attacker_cinematic_attack${i}_2`);
          const statsParam = searchParams.get(`attacker_stats${i}`);
          const bonusParam = searchParams.get(`attacker_bonuses${i}`);

          if (!attackerId || !quickMoveId || !chargedMoveId) {
            throw new Error(`Missing Pokémon or moves for slot ${i}.`);
          }

          const attacker = PoGoAPI.getPokemonPBByID(attackerId, pokemonList, isChallengeActive)[0];
          if (!attacker) throw new Error(`Unknown attacker Pokémon: ${attackerId}`);

          const quickMove = PoGoAPI.getMovePBByID(quickMoveId, allMoves, isChallengeActive);
          const chargedMove = PoGoAPI.getMovePBByID(chargedMoveId, allMoves, isChallengeActive);
          const secondChargedMove = secondChargedMoveId
            ? PoGoAPI.getMovePBByID(secondChargedMoveId, allMoves, isChallengeActive)
            : null;

          if (!quickMove || !chargedMove) throw new Error(`Missing move data for slot ${i}.`);

          quickMoves.push(quickMove);
          chargedMoves.push(chargedMove);
          secondChargedMoves.push(secondChargedMove);
          attackers.push(attacker);
          attackerStats.push(
            statsParam ? statsParam.split(",").map((value) => parseFloat(value)) : [50, 15, 15, 15]
          );

          const bonus = bonusParam
            ? bonusParam.split(",")
            : [searchParams.get("weather") ?? "EXTREME", "false", "false", "0"];
          attackerBonuses.push([
            bonus[0] || searchParams.get("weather") || "EXTREME",
            bonus[1] === "true",
            bonus[2] === "true",
            parseFloat(bonus[3] ?? "0"),
          ]);
        }

        

        const defenderStatsParam = searchParams.get("defender_stats") ?? "50,15,15,15";
        const defenderStats = defenderStatsParam.split(",").map((value) => parseFloat(value));
        const defenderBonusParam = searchParams.get("defender_bonuses") ?? "EXTREME,false,false,0";
        const defenderBonus = defenderBonusParam.split(",");
        const weather = searchParams.get("weather") ?? attackerBonuses[0][0];

        if (cancelled) return;

        setConfig({
          attackers,
          defender,
          quickMoves,
          chargedMoves,
          secondChargedMoves,
          defenderQuickMove,
          defenderChargedMove,
          attackerStats,
          defenderStats,
          attackerBonuses,
          defenderBonuses: [
            weather,
            defenderBonus[1] === "true",
            defenderBonus[2] === "true",
            parseFloat(defenderBonus[3] ?? "0"),
          ],
          raidMode,
          weather,
          advEffect: searchParams.get("adv_effect") ?? "none",
          relobbyTime: parseInt(searchParams.get("relobby_time") ?? "8"),
          energyResolveBug: searchParams.get("energy_resolve_bug") === "true",
          enableSubstitute: searchParams.get("enable_substitute") === "true",
          useDefaultRaidSettings: isChallengeActive,
          types,
          allMoves,
          allEnglishText,
          imageLinks,
        });
        setError(null);

        localStorage.getItem("showHPOnSoloRaid") === "false" ? setShowHPValues(false) : setShowHPValues(true);
        localStorage.getItem("showDPSOnSoloRaid") === "false" ? setShowDPS(false) : setShowDPS(true);
        localStorage.getItem("showKeybinds") === "true" ? setShowKeybinds(true) : setShowKeybinds(false);
        localStorage.getItem("showPokebattlerSprites") === "false" ? setShowPokebattlerSprites(false) : setShowPokebattlerSprites(true);
        setUseCssFullscreenFallback(localStorage.getItem("raidGameUseCssFullscreenFallback") === "true");

        setGameStyle(localStorage.getItem("raidGameStyle") === "true");
        setTopographyDisabled(localStorage.getItem("raidGameTopographyDisabled") === "true");
        setShowDodgeButton(localStorage.getItem("raidGameShowDodgeButton") !== "false");
        setShowEnemyAnimationProgress(localStorage.getItem("raidGameEnemyAnimationDuration") === "true");
        setShowHPPopups(localStorage.getItem("raidGameHPValues") !== "false");
        setKeybinds(JSON.parse(localStorage.getItem("keybinds") || "{}"));

        setLimitedRaidCompletions(JSON.parse(localStorage.getItem("limitedChallengeCompletions") || "[]"));

      } catch (loadError) {
        if (cancelled) return;
        setConfig(null);
        setError(loadError instanceof Error ? loadError.message : "Could not load the player configuration.");
      }
    };

    loadConfig();
    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  
  useEffect(() => {
    const updateDarkMode = () => {
      setDarkMode(document.documentElement.classList.contains("dark"));
    };

    updateDarkMode();
    const observer = new MutationObserver(updateDarkMode);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const updateFullscreen = () => {
      setIsFullscreen(document.fullscreenElement === gameCardRef.current);
    };

    document.addEventListener("fullscreenchange", updateFullscreen);
    return () => document.removeEventListener("fullscreenchange", updateFullscreen);
  }, []);

  useEffect(() => {
    if (!isImmersiveFullscreen) return;

    const root = document.documentElement;
    const body = document.body;
    const previousRootOverflow = root.style.overflow;
    const previousBodyOverflow = body.style.overflow;
    root.style.overflow = "hidden";
    body.style.overflow = "hidden";

    return () => {
      root.style.overflow = previousRootOverflow;
      body.style.overflow = previousBodyOverflow;
    };
  }, [isImmersiveFullscreen]);

  const createInitialSimulation = (currentConfig: PlayerConfig) =>
    PoGoAPI.RealTimeSimulatorAllyTurnRaid(
      currentConfig.attackers,
      currentConfig.defender,
      currentConfig.quickMoves,
      currentConfig.chargedMoves,
      currentConfig.secondChargedMoves,
      currentConfig.defenderQuickMove,
      currentConfig.defenderChargedMove,
      currentConfig.attackerStats,
      currentConfig.attackerBonuses,
      currentConfig.defenderBonuses,
      currentConfig.raidMode,
      currentConfig.weather,
      currentConfig.advEffect,
      "init",
      null,
      currentConfig.types,
      currentConfig.allMoves,
      currentConfig.relobbyTime,
      currentConfig.energyResolveBug,
      currentConfig.useDefaultRaidSettings,
      currentConfig.enableSubstitute,
    );

  useEffect(() => {
    if (!config) return;
    setGameStatus(createInitialSimulation(config));
    setRunning(false);
    setHasStartedRaid(false);
  }, [config]);

  const initializeSimulation = () => {
    if (!config) return;
    const status = createInitialSimulation(config);
    setGameStatus(status);
    setHasStartedRaid(true);
    setRunning(true);
  };

  useEffect(() => {
    // Reloads the enemy' realtime hit ats
    if (!config || !gameStatus) return;
    if (!running) {
      const stopTime = PoGoAPI.getTimeSeconds();

      const isCastingMove = !gameStatus.enemyPrepPhase;
      const durationLeft = isCastingMove ? (gameStatus.enemyCooldown == 0 ? gameStatus.enemyActiveMove?.move.durationMs / 1000 : gameStatus.enemyCooldown) : gameStatus.enemyCooldown;

      setPauseTime(stopTime);
      setGameStatus((current) => {
          if (!current) return current;
          const updatedStatus = cloneRaidStatus(current);
          updatedStatus.enemyMoveHitAtRealTime = ((stopTime + durationLeft)*2)/2;
          if (updatedStatus.simulationLog.length > 0) {
            updatedStatus.simulationLog[updatedStatus.simulationLog.length - 1].lastDamageReceivedFromEnemy = 0;
            updatedStatus.simulationLog[updatedStatus.simulationLog.length - 1].lastDamageDoneToEnemy = 0;
          }
          return updatedStatus;
        });
      return;
    } else {
      if (pauseTime > 0) {
        let timeDiff = PoGoAPI.getTimeSeconds() - pauseTime;
        
        setGameStatus((current) => {
          if (!current) return current;
          const updatedStatus = cloneRaidStatus(current);
          updatedStatus.enemyMoveHitAtRealTime += timeDiff;
          if (updatedStatus.simulationLog.length > 0) {
            updatedStatus.simulationLog[updatedStatus.simulationLog.length - 1].lastDamageReceivedFromEnemy = 0;
            updatedStatus.simulationLog[updatedStatus.simulationLog.length - 1].lastDamageDoneToEnemy = 0;
          }
          return updatedStatus;
        });
        setPauseTime(0);
      }
    }

  }, [running])

  const winHandledRef = useRef(false);

  // 1. El intervalo solo avanza la simulación
  useEffect(() => {
      if (!running || !config || !gameStatus) return;

      const interval = window.setInterval(() => {
          setShowDamageCounterEnemy(true);
          window.setTimeout(() => setShowDamageCounterEnemy(false), 450);

          setGameStatus((current) => {
              if (!current) return current;
              const tickResult = runPlayerSimulationAction(config, "tick", current);
              return tickResult.isRelobby === 2 &&
                  !tickResult.timeout &&
                  tickResult.enemyPokemonDamage < tickResult.enemyPokemonMaxHealth
                  ? runPlayerSimulationAction(config, "relobby", tickResult)
                  : tickResult;
          });
      }, 500);

      return () => window.clearInterval(interval);
  }, [running, config]);

  // 2. Reacciona al final del combate
  useEffect(() => {
      if (!gameStatus || !config) return;

      const won = gameStatus.enemyPokemonDamage >= gameStatus.enemyPokemonMaxHealth;
      if (won || gameStatus.timeout) setRunning(false);

      if (!won) {
          winHandledRef.current = false; // listo para el siguiente combate
          return;
      }
      if (winHandledRef.current || eventRef[0] === "") return;
      winHandledRef.current = true; // cambia al instante

      const newCompletion = {
          eventCode: eventRef[1],
          dateRecorded: new Date().toISOString(),
          raidPokemonId: config.defender.pokemonId,
          raidWeather: config.weather,
          raidAdventureEffect: config.advEffect,
          raidFastMove: config.defenderQuickMove.moveId,
          raidCinematicMove: config.defenderChargedMove.moveId,
          legacyCompletion: isLegacyChallenge,
      };

      const saved = localStorage.getItem("limitedChallengeCompletions");
      const completions = saved ? JSON.parse(saved) : [];
      if (!completions.some((c: any) => c.eventCode === newCompletion.eventCode)) {
          completions.push(newCompletion);
          localStorage.setItem("limitedChallengeCompletions", JSON.stringify(completions));
      }

      setLimitedRaidCompletions((current) => {
          if (!current) return [newCompletion];
          return current.some((c) => c.eventCode === newCompletion.eventCode)
              ? current
              : [...current, newCompletion];
      });

      postChallengeEntry(newCompletion.eventCode);
  }, [gameStatus]);

  const sendAction = (action: string) => {
    if (!running || !config || !gameStatus) return;
    if (action !== "relobby" && gameStatus.isRelobby !== 0) return;
    if (action !== "relobby" && gameStatus.allyCooldown > 0) return;
    if (
      action === "dodge" &&
      gameStatus.allyPokemonDamage[gameStatus.activeAllyIndex] >= gameStatus.allyPokemonMaxHealth[gameStatus.activeAllyIndex]
    ) return;

    const realTimeAction =
      action === "fast" ? "rt-fast" :
      action === "charged" ? "rt-charged" :
      action === "charged2" ? "rt-charged2" :
      action === "dodge" ? "rt-dodge" :
      action;

    setGameStatus((current) => {
      if (!current) return current;
      if (action !== "relobby" && current.isRelobby !== 0) return current;
      if (action !== "relobby" && current.allyCooldown > 0) return current;
      if (
        action !== "relobby" &&
        !action.startsWith("switch") &&
        current.allyPokemonDamage[current.activeAllyIndex] >= current.allyPokemonMaxHealth[current.activeAllyIndex]
      ) {
        return current;
      }

      return runPlayerSimulationAction(config, realTimeAction, current);
    });

    if (action === "dodge") {
      setIsAllyDodging(true);
    }
  };

  const getHealthColor = (percent: number) => {
    if (percent >= 50) return "bg-green-500";
    if (percent >= 25) return "bg-yellow-500";
    return "bg-red-500";
  };
  const getMoveType = (move: any) =>
    String(move?.type ?? "normal").replace("POKEMON_TYPE_", "").toLowerCase();
  const getMoveTypeClass = (move: any) =>
    `type-${String(move?.type ?? "normal").replace("POKEMON_TYPE_", "").toLowerCase()}`;
  const getMoveName = (move: any) =>
    move?.moveId ? PoGoAPI.formatMoveName(move.moveId) : "Move";
  const allyChargedMoveMessage = gameStatus?.allyActiveMove?.isCharged
    ? `Using ${getMoveName(gameStatus.allyActiveMove.move)}`
    : null;
  const getPlayerMessage = (message?: string | null) =>
    message?.replace(/\s+for [\d,.]+ damage!/i, "!");
  const toggleGameFullscreen = async () => {
    const card = gameCardRef.current;
    if (!card) return;

    if (isImmersiveFullscreen) {
      setIsImmersiveFullscreen(false);
      setFullscreenError(null);
      return;
    }

    if (document.fullscreenElement === card) {
      try {
        await document.exitFullscreen();
        setFullscreenError(null);
      } catch (fullscreenRequestError) {
        setFullscreenError(
          fullscreenRequestError instanceof Error
            ? fullscreenRequestError.message
            : "Could not exit fullscreen mode.",
        );
      }
      return;
    }

    if (
      useCssFullscreenFallback ||
      !document.fullscreenEnabled ||
      typeof card.requestFullscreen !== "function"
    ) {
      setIsImmersiveFullscreen(true);
      setFullscreenError(null);
      return;
    }

    try {
      await card.requestFullscreen();
      setFullscreenError(null);
    } catch (fullscreenRequestError) {
      console.warn("Native fullscreen request failed; using the CSS fallback.", fullscreenRequestError);
      setIsImmersiveFullscreen(true);
      setFullscreenError(null);
    }
  };
  const getMoveAnimationDuration = (move: any) => {
    const durationMs = Number(move?.durationMs);
    const normalizedDurationMs = Number.isFinite(durationMs) && durationMs > 0
      ? Math.ceil(durationMs / 500) * 500
      : 1000;

    return `${normalizedDurationMs / 2}ms`;
  };

  const activeIndex = gameStatus?.activeAllyIndex ?? 0;
  const fullscreenActive = isFullscreen || isImmersiveFullscreen;
  const topographyColor = config
    ? pokemonTypeColors[PoGoAPI.formatTypeName(config.defender.type).toLowerCase()] ?? "#4fff60"
    : "#4fff60";
  const topographySecondColor = config?.defender.type2
    ? pokemonTypeColors[PoGoAPI.formatTypeName(config.defender.type2).toLowerCase()]
    : undefined;
  const allySprite = useMemo(
    () => config && PoGoAPI.getPokemonImageByID(config.attackers[activeIndex].pokemonId, config.imageLinks),
    [config, activeIndex],
  );
  const allySpriteFilter = config
    ? [
        gameStatus?.hasDodged ? "brightness(0.8)" : undefined,
        getShadowSpriteFilter(config.attackers[activeIndex].pokemonId),
      ].filter(Boolean).join(" ") || undefined
    : undefined;
  const enemySprite = useMemo(
    () => config && PoGoAPI.getPokemonImageByID(config.defender.pokemonId, config.imageLinks),
    [config],
  );
  const allySpriteMovement = isAllyDodging
    ? "pokemon-ally-dodging"
    : gameStatus?.allyCurrentMessage?.damage
    ? "translate-x-8 scale-110"
    : gameStatus?.allyActiveMove
      ? "raid-ally-attacking"
      : "translate-x-0 scale-100";
  const enemySpriteMovement = gameStatus?.enemyCurrentMessage?.damage
    ? "-translate-x-8 scale-110"
    : gameStatus?.enemyActiveMove && !gameStatus.enemyPrepPhase
      ? "raid-enemy-attacking"
      : "translate-x-0 scale-100";
  const raidRemaining = config && gameStatus
    ? Math.max(0, PoGoAPI.getRaidTime(config.raidMode) - gameStatus.timer)
    : 0;
  const isRaidTimeWarning = raidRemainingRedColorNumList.includes(raidRemaining);
  const bossHealthPercent = gameStatus && gameStatus.enemyPokemonMaxHealth > 0
    ? Math.max(
        0,
        Math.ceil(((gameStatus.enemyPokemonMaxHealth - gameStatus.enemyPokemonDamage) /
          gameStatus.enemyPokemonMaxHealth) *
          100),
      )
    : 0;
  const bossBackHealthPercent = gameStatus && gameStatus.enemyPokemonMaxHealth > 0
    ? Math.max(
        0,
        Math.ceil((((parseInt(gameStatus.simulationLog[gameStatus.simulationLog.length - 2]?.enemyHP) || 0)) /
          gameStatus.enemyPokemonMaxHealth) *
          100),
      )
    : 0;
  const bossHealthColor = bossHealthPercent > 50
    ? "bg-green-500"
    : bossHealthPercent > 25
      ? "bg-yellow-500"
      : "bg-red-500";
  const startSimulatorGesture = (x: number, y: number, target: EventTarget | null) => {
    suppressSimulatorClick.current = false;
    pointerStart.current = {
      x,
      y,
      target: target as HTMLElement,
    };
  };
  const handlePagePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return;
    startSimulatorGesture(event.clientX, event.clientY, event.target);
  };
  const handlePageTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 1) {
      pointerStart.current = null;
      return;
    }

    const touch = event.touches[0];
    startSimulatorGesture(touch.clientX, touch.clientY, event.target);
  };
  const handlePagePointerCancel = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "touch") {
      pointerStart.current = null;
    }
  };
  const handlePageTouchCancel = () => {
    pointerStart.current = null;
  };
  const handleSimulatorClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!suppressSimulatorClick.current || event.detail === 0) return;

    suppressSimulatorClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  async function postChallengeEntry(challengeCode: string) {
        try {
            const res = await fetch(`/api/challenge/${encodeURIComponent(challengeCode)}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    challengeCode: challengeCode,
                })
            });
            if (!res.ok) {
                console.error("Failed to post challenge entry:", res.status, res.statusText);
                return;
            }
            const data = await res.json();
            console.log("Challenge entry posted successfully:", data);
        } catch (err) {
            console.error("Error posting challenge entry:", err);
        }
    }

  const keybindText = (key: string) => {
    if (!key) return "";
    if (!showKeybinds) return "";
    const keyParts = key.split("+");
    return "["+keyParts.map((k) => k.charAt(0).toUpperCase() + k.slice(1)).join(" + ")+"]";
  };

  const finishSimulatorGesture = (x: number, y: number, releaseTarget: EventTarget | null) => {
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start) return;

    const deltaX = x - start.x;
    const deltaY = y - start.y;
    const target = start.target;
    const endTarget = releaseTarget as HTMLElement;
    const startedOnControl = target.closest("button, a, input, select, textarea");
    const endedOnControl = endTarget.closest("button, a, input, select, textarea");
    const startedNoFast = target.closest("[data-no-fast]");
    const endedNoFast = endTarget.closest("[data-no-fast]");
    const isHorizontalSwipe = Math.abs(deltaX) >= 45 && Math.abs(deltaX) > Math.abs(deltaY);
    if (isHorizontalSwipe) {
      sendAction("dodge");
      if (startedOnControl || endedOnControl) {
        suppressSimulatorClick.current = true;
        window.setTimeout(() => {
          suppressSimulatorClick.current = false;
        }, 0);
      }
      return;
    }

    const blockedButton = target.closest("button") as HTMLButtonElement | null;
    if (blockedButton?.disabled && target.closest("[data-fast-fallback]")) {
      if (gameStatus?.allyCooldown === 0) sendAction("fast");
      return;
    }

    if (blockedButton?.disabled) {
      if (
        !blockedButton.hasAttribute("data-no-fast") &&
        gameStatus?.allyCooldown === 0
      ) {
        sendAction("fast");
      }
      return;
    }

    if (startedOnControl || endedOnControl || startedNoFast || endedNoFast) return;
    if (!gameStatus || gameStatus.allyCooldown > 0) return;
    sendAction("fast");
  };
  const handlePagePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return;
    finishSimulatorGesture(event.clientX, event.clientY, event.target);
  };
  const handlePageTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const touch = event.changedTouches[0];
    if (touch) {
      finishSimulatorGesture(touch.clientX, touch.clientY, event.target);
    }
  };

  const clickSparkSettings = {
    sparkColor: gameStyle ? "#fff" : darkMode ? "#fff" : "#000",
    shape: "dot",
    sparkCount: 1000,
    sparkSize: 18,
    sparkRadius: 40,
    duration: 500,
    randomness: 0,
  };

  useHotkeys([
    [keybinds?.openBattlePartyMenu || "Space", () => {
      if (hasStartedRaid) {
        if (showPokemonWindow) {
          closePokemonWindow();
        } else {
          openPokemonWindow();
        }
      }
    }],
    [keybinds?.pause || "T", () => {
      if (hasStartedRaid) {
        setRunning(!running);
      }
    }],
    [keybinds?.fastAttack || "W", () => {
      if (!hasStartedRaid) {
        initializeSimulation();
      }
      if (gameStatus?.allyCooldown === 0) sendAction("fast");
    }],
    [keybinds?.chargedAttack1 || "Q", () => {
      if (gameStatus?.allyCooldown === 0)
        if (gameStatus?.allyEnergy[gameStatus.activeAllyIndex] >= -config?.chargedMoves[gameStatus.activeAllyIndex].energyDelta) {
          sendAction("charged");
        } else {
          sendAction("fast");
        }
    }],
    [keybinds?.chargedAttack2 || "E", () => {
      if (gameStatus?.allyCooldown === 0)
        if (config?.secondChargedMoves[gameStatus.activeAllyIndex] && gameStatus?.allyEnergy[gameStatus.activeAllyIndex] >= -config?.secondChargedMoves[gameStatus.activeAllyIndex].energyDelta) {
          sendAction("charged2");
        } else {
          sendAction("fast");
        }
    }],
    [keybinds?.dodgeRight || "D", () => {
      if (gameStatus?.allyCooldown === 0) sendAction("dodge");
    }],
    [keybinds?.dodgeLeft || "A", () => {
      if (gameStatus?.allyCooldown === 0) sendAction("dodge");
    }],
    [keybinds?.relobby || "R", () => {
      if (gameStatus?.allyCooldown === 0) sendAction("relobby");
    }],
    [keybinds?.swapPokemonSlot1 || "U", () => {
      if (gameStatus?.allyCooldown === 0 && (showPokemonWindow || !gameStyle)) {
        sendAction(gameStatus?.relobbyWasPerformed && config?.enableSubstitute ? "switch1" : "switch0");
        closePokemonWindow();
      }
    }],
    [keybinds?.swapPokemonSlot2 || "I", () => {
      if (gameStatus?.allyCooldown === 0 && (showPokemonWindow || !gameStyle) && config?.attackers &&config?.attackers.length > 1) {
        sendAction(gameStatus?.relobbyWasPerformed && config?.enableSubstitute ? "switch0" : "switch1");
        closePokemonWindow();
      }
    }],
    [keybinds?.swapPokemonSlot3 || "O", () => {
      if (gameStatus?.allyCooldown === 0 && (showPokemonWindow || !gameStyle) && config?.attackers &&config?.attackers.length > 2) {
        sendAction("switch2");
        closePokemonWindow();
      }
    }],
    [keybinds?.swapPokemonSlot4 || "J", () => {
      if (gameStatus?.allyCooldown === 0 && (showPokemonWindow || !gameStyle) && config?.attackers &&config?.attackers.length > 3) {
        sendAction("switch3");
        closePokemonWindow();
      }
    }],
    [keybinds?.swapPokemonSlot5 || "K", () => {
      if (gameStatus?.allyCooldown === 0 && (showPokemonWindow || !gameStyle) && config?.attackers &&config?.attackers.length > 4) {
        sendAction("switch4");
        closePokemonWindow();
      }
    }],
    [keybinds?.swapPokemonSlot6 || "L", () => {
      if (gameStatus?.allyCooldown === 0 && (showPokemonWindow || !gameStyle) && config?.attackers &&config?.attackers.length > 5) {
        sendAction("switch5");
        closePokemonWindow();
      }
    }],
    [keybinds?.restart || "F", () => {
      if (hasStartedRaid) {
        setRunning(false);
        initializeSimulation();
      }
    }]
    
  ]);
  
  useEffect(() => {
    if (config && englishText) {
      document.title = `Realtime Battle against ${PoGoAPI.getPokemonNamePB(config?.defender.pokemonId, englishText) || "an opponent"} | PokéChespin Max Rankings`;
    }
  }, [config, englishText]);

  const order = config?.attackers?.map((_, i) => i) || [];

  if (config?.enableSubstitute && gameStatus?.relobbyWasPerformed && order.length > 1) {
      [order[0], order[1]] = [order[1], order[0]];
  }

  return (
    <>
      <Navbar />
      <ClickSparkWithProps
        {...clickSparkSettings}
        disabled={gameStyle}
      >
      <div
        className="container mx-auto max-w-3xl px-4 pb-10"
        style={{ touchAction: "pan-y" }}
        onClickCapture={handleSimulatorClickCapture}
        onPointerDown={gameStyle ? undefined : handlePagePointerDown}
        onPointerUp={gameStyle ? undefined : handlePagePointerUp}
        onPointerCancel={handlePagePointerCancel}
        onTouchStart={gameStyle ? undefined : handlePageTouchStart}
        onTouchEnd={gameStyle ? undefined : handlePageTouchEnd}
        onTouchCancel={gameStyle ? undefined : handlePageTouchCancel}
      >
        
        <Card className="relative mt-4">
          <CardHeader>
            <CardTitle>PokéChespin Realtime Raid Player (BETA)</CardTitle>
            <CardDescription>
              Play the configured raid using the same turn-based battle engine, but with real-time interaction.
            </CardDescription>
            <CardDescription>
              This is a recreation of the raid battle system from Pokémon GO, and is not affiliated with Niantic, Scopely Explore, or The Pokémon Company.
            </CardDescription>
          </CardHeader>
          <CardContent>
            To start the raid, click the "Start Raid" button below. It is highly recommended to play on mobile devices. Clicking anywhere in the main card will default to use a Fast Attack.
          </CardContent>
          <CardContent>
            Additional configurations:
            <p>Relobby Time: {config?.relobbyTime || 0}s</p>
            <p>Weather: {config?.weather || "None"}</p>
            <p>Adventure Effect: {config?.advEffect || "None"}</p>
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                className="w-full rounded-lg bg-primary py-2 text-white"
                onClick={() => {
                  window.location.href = "/" + window.location.search;
                }}
              >
                Back to PokéChespin for Raids
              </button>
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-border p-1" aria-label="Raid interface">
                <Button
                  type="button"
                  size="sm"
                  variant={!gameStyle ? "default" : "ghost"}
                  data-no-fast
                  aria-pressed={!gameStyle}
                  onClick={() => {
                    setGameStyle(false);
                    closePokemonWindow();
                    localStorage.setItem("raidGameStyle", "false");
                  }}
                >
                  Classic UI
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={gameStyle ? "default" : "ghost"}
                  data-no-fast
                  aria-pressed={gameStyle}
                  onClick={() => {
                    setGameStyle(true);
                    localStorage.setItem("raidGameStyle", "true");
                  }}
                >
                  Game UI
                </Button>
              </div>
            </div>
            <Button className="mt-4 grid grid-cols-1 gap-2 w-full" onClick={() => {
              setShowKeybinds(!showKeybinds)
              localStorage.setItem("showKeybinds", (!showKeybinds).toString())
            }}>
              {showKeybinds ? "Hide" : "Show"} Keybinds
            </Button>
            <Button className="mt-4 grid grid-cols-1 gap-2 w-full" onClick={() => {
              setShowPokebattlerSprites(!showPokebattlerSprites)
              localStorage.setItem("showPokebattlerSprites", (!showPokebattlerSprites).toString())
            }}>
              {showPokebattlerSprites ? "Show Pokémon Showdown Sprites" : "Show Pokémon GO Sprites"} 
            </Button>
            {gameStyle && (
              <Button
                type="button"
                className="mt-4 grid grid-cols-1 gap-2 w-full"
                aria-pressed={useCssFullscreenFallback}
                onClick={() => {
                  const nextValue = !useCssFullscreenFallback;
                  setUseCssFullscreenFallback(nextValue);
                  localStorage.setItem("raidGameUseCssFullscreenFallback", nextValue.toString());
                }}
              >
                CSS fullscreen fallback (iOS): {useCssFullscreenFallback ? "ON" : "OFF"}
              </Button>
            )}
            {gameStyle && (
              <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Button onClick={() => {
                  setTopographyDisabled(!topographyDisabled)
                  localStorage.setItem("raidGameTopographyDisabled", (!topographyDisabled).toString())
                }}>
                  {topographyDisabled ? "Enable" : "Disable"} Background
                </Button>
                <Button onClick={() => {
                  setShowDodgeButton(!showDodgeButton)
                  localStorage.setItem("raidGameShowDodgeButton", (!showDodgeButton).toString())
                }}>
                  {showDodgeButton ? "Hide" : "Show"} Dodge Button
                </Button><Button onClick={() => {
                  setShowEnemyAnimationProgress(!showEnemyAnimationProgress)
                  localStorage.setItem("raidGameEnemyAnimationDuration", (!showEnemyAnimationProgress).toString())
                }}>
                  {showEnemyAnimationProgress ? "Hide" : "Show"} Enemy Animation Progress
                </Button>
                <Button onClick={() => {
                  setShowHPPopups(!showHPPopups)
                  localStorage.setItem("raidGameHPValues", (!showHPPopups).toString())
                }}>
                  {showHPPopups ? "Hide" : "Show"} HP Popups
                </Button>
              </div>
            )}
          </CardContent>
          
        </Card>
        <Card className="relative mt-4">
          <CardHeader>
            <div className="flex items-start justify-between gap-2">
              {gameStatus && hasStartedRaid && !gameStyle && (
                <Button
                  variant="outline"
                  size="sm"
                  data-no-fast
                  onClick={() => {
                    setRunning(false);
                    initializeSimulation();
                  }}
                >
                  Restart {keybindText(keybinds!.restart)}
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {error && (
              <div className="rounded-lg border border-red-300 p-4 text-red-600">
                {error}
              </div>
            )}

            {!config && !error && <p>Loading raid configuration...</p>}

            {config && gameStatus && (
              gameStyle ? (
                
                <div
                  ref={gameCardRef}
                  className={`raid-game-background relative mx-auto max-w-[430px] select-none overflow-hidden rounded-3xl border border-stone-600 text-white shadow-xl ${isImmersiveFullscreen ? "raid-game-background--immersive" : ""}`}
                  style={{ touchAction: isImmersiveFullscreen ? "none" : "pan-y",
                    backgroundColor: topographyColor
                   }}
                  onPointerDown={handlePagePointerDown}
                  onPointerUp={handlePagePointerUp}
                   onPointerCancel={handlePagePointerCancel}
                   onTouchStart={handlePageTouchStart}
                   onTouchEnd={handlePageTouchEnd}
                   onTouchCancel={handlePageTouchCancel}
                  
                >
                  <ClickSparkWithProps
                    {...clickSparkSettings}
                    className="raid-game-spark-layer relative z-10"
                    disabled={false}
                  >
                  <div className={"raid-game-topography pointer-events-none absolute inset-0 z-0"} aria-hidden="true" style={{
                    backgroundColor: topographyDisabled ? topographyColor+"20" : undefined
                   }}>
                    {!topographyDisabled && (
                      <Topography
                      color={topographyColor}
                      flash={isRaidTimeWarning}
                      lineCount={30}
                      lineWidth={0.9}
                      elevation={0.5}
                      foreground={0.2}
                      tilt={45}
                      speed={0.23}
                      direction="forward"
                      glow={0.9}
                      depthOfField={0}
                      fog={0.75}
                      hoverEffect="light"
                      clickEffect="none"
                      majorLines
                      scale={1.5}
                      detail={1}
                      morph={1}
                      brightness={2}
                      markers="dots"
                      glitch={0}
                      opacity={0.6}
                      mouseInteraction
                      mouseRadius={2.2}
                      mouseStrength={0}
                      trail={0.3}
                      parallax={0.42}
                      intro={false}
                      lightMode={false}
                      dpr={fullscreenActive ? 1 : undefined}
                      style={{
                        width: "100%",
                        height: "100%",
                        backgroundColor: topographySecondColor
                          ? `${topographySecondColor}10`
                          : undefined,
                      }}
                    />
                    )}
                  </div>
                  
                  <div className="raid-game-panel px-4 pb-3 pt-4">
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold">
                          {PoGoAPI.getPokemonNamePB(config.defender.pokemonId, config.allEnglishText)}
                        </p>
                        <p className="text-xs text-stone-300">{PoGoAPI.raidSurname(config.raidMode)} Raid Boss</p>
                      </div>                   
                      <strong className="rounded-full bg-stone-200 px-3 py-1 text-sm text-black">{raidRemaining.toFixed(0)}s</strong>
                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-stone-400 bg-amber-50 text-stone-900 hover:bg-amber-100 hover:text-black"
                          data-no-fast
                          onClick={() => {
                            setRunning(false);
                            initializeSimulation();
                          }}
                        >
                          Restart {keybindText(keybinds!.restart)}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-stone-400 bg-amber-50 text-stone-900 hover:bg-amber-100 hover:text-black"
                          data-no-fast
                          onClick={toggleGameFullscreen}
                        >
                          {fullscreenActive ? "Exit" : "Fullscreen"}
                        </Button>
                      </div>
                    </div>
                    <div className="relative h-3 overflow-hidden rounded-full bg-stone-300">
                      <div
                        className={"relative z-10 h-full transition-[width,background-color] " + bossHealthColor}
                        style={{
                          width: `${bossHealthPercent}%`,
                        }}
                      />
                      <div
                        className="absolute inset-y-0 left-0 z-0 transition-[width,background-color] bg-orange-500"
                        style={{
                          width: `${bossBackHealthPercent}%`,
                        }}
                      />
                    </div>
                    {fullscreenError && (
                      <p className="mt-2 text-xs text-red-200" role="alert">
                        {fullscreenError}
                      </p>
                    )}
                    <div className="mt-2 flex items-start justify-between gap-2">
                      <div className="flex flex-col items-start gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-14 w-14 whitespace-normal rounded-lg border-stone-400 bg-amber-50 px-1 text-[10px] leading-tight text-stone-900 hover:bg-amber-100 hover:text-black"
                          data-no-fast
                          onClick={() => sendAction("relobby")}
                          disabled={
                            !running ||
                            gameStatus.timer < 1 ||
                            gameStatus.simulationLog.length === 0
                          }
                        >
                          Relobby {keybindText(keybinds!.relobby)}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-14 w-14 whitespace-normal rounded-lg border-stone-400 bg-amber-50 px-1 text-[10px] leading-tight text-stone-900 hover:bg-amber-100 hover:text-black"
                          data-no-fast
                          onClick={() => setRunning((current) => !current)}
                          disabled={gameStatus.timeout || gameStatus.enemyPokemonDamage >= gameStatus.enemyPokemonMaxHealth}
                        >
                          {running ? "Pause" : "Resume"} {keybindText(keybinds!.pause)}
                        </Button>
                        
                      </div>
                      <div className="flex max-w-[58%] flex-col items-end gap-1">
                        { showHPValues && (
                          <span className="rounded-full bg-amber-50/90 px-3 py-1 text-xs font-semibold text-stone-800">
                            {Math.max(0, gameStatus.enemyPokemonMaxHealth - gameStatus.enemyPokemonDamage)} / {gameStatus.enemyPokemonMaxHealth} HP
                          </span>
                        )}
                        
                        {gameStatus.globalCurrentMessage?.message && (
                          <p className="text-right text-[10px] leading-tight text-stone-300">
                            {gameStatus.globalCurrentMessage.message}
                          </p>
                        )}
                        {showDPS && (
                          <p className="text-right text-[10px] leading-tight text-stone-300">
                            DPS: {gameStatus.enemyPokemonDamage > 0 && gameStatus.timer > 0
                              ? (gameStatus.enemyPokemonDamage / gameStatus.timer).toFixed(2)
                              : "0.00"
                            }
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div
                    className="raid-game-stage relative h-[min(58vh,520px)] min-h-[390px] overflow-hidden"
                    style={{ touchAction: "pan-y" }}
                    aria-label="Battlefield: tap to use a fast attack or swipe horizontally to dodge"
                  >
                    <div className="absolute left-1/2 top-[42%] h-10 w-44 -translate-x-1/2 rounded-[50%] bg-stone-800/15 blur-sm" />
                    {gameStatus.enemyActiveMove?.isCharged &&
                      !gameStatus.enemyPrepPhase &&
                      gameStatus.enemyCurrentMessage?.message && (
                      <p
                        className="absolute right-4 z-10 w-2/3 rounded-lg bg-black/80 px-2 py-1 text-right text-base font-semibold leading-tight text-white shadow"
                        style={{ top: "calc(50% - 5.25rem)" }}
                        role="status"
                      >
                        {gameStatus.enemyCurrentMessage.message}
                      </p>
                    )}
                    {showEnemyAnimationProgress && gameStatus.enemyActiveMove && !gameStatus.enemyPrepPhase && (
                      <EnemyAnimationProgress
                        className="transition-none absolute right-[8%] top-[10%] z-10 h-2 w-36 rounded-full bg-white-300"
                        hitAtRealTime={gameStatus.enemyMoveHitAtRealTime}
                        durationMs={gameStatus.enemyActiveMove.move.durationMs}
                        running={running}
                        typeClass={getMoveTypeClass(gameStatus.enemyActiveMove.move)}
                      />
                    )}
                    {showDodgeButton && (
                      <Button
                        className="absolute right-4 top-1/2 z-10 h-16 w-16 -translate-y-1/2 rounded-lg border border-amber-800 bg-amber-700 p-1 text-xs text-white hover:bg-amber-800"
                        disabled={!running || gameStatus.allyCooldown > 0}
                        onClick={() => sendAction("dodge")}
                      >
                        Dodge
                    </Button>)}
                    {(gameStatus.simulationLog[gameStatus.simulationLog.length - 1]?.receivedDodgedDamage == true ||
                    gameStatus.simulationLog[gameStatus.simulationLog.length - 2]?.receivedDodgedDamage == true) && (
                      <p
                        className="absolute right-4 top-1/2 z-10 w-1/3 rounded-lg bg-black/80 px-2 py-1 text-right text-base font-semibold leading-tight text-white shadow"
                        style={{ top: "calc(95% - 5.25rem)" }}
                        role="status"
                      >
                        Dodged!
                      </p>
                    )}
                    <SpriteWithFallback
                      src={showPokebattlerSprites ? "https://static.pokebattler.com/assets/pokemon/128/" + enemySprite : PoGoAPI.getShowdownSprite(config.defender.pokemonId)}
                      fallbackSrc={"https://static.pokebattler.com/assets/pokemon/128/" + enemySprite}
                      alt={PoGoAPI.getPokemonNamePB(config.defender.pokemonId, config.allEnglishText)}
                      draggable={false}
                      className={"pointer-events-none absolute right-[8%] top-[2%] h-36 w-36 select-none object-contain drop-shadow-lg sm:h-44 sm:w-44 " + enemySpriteMovement}
                      style={gameStatus.enemyActiveMove && !gameStatus.enemyPrepPhase ? { animationDuration: getMoveAnimationDuration(gameStatus.enemyActiveMove.move) } : undefined}
                    />
                    {showHPPopups && showDamageCounterEnemy && gameStatus.simulationLog.length > 1 && gameStatus.simulationLog[gameStatus.simulationLog.length - 1]?.lastDamageDoneToEnemy > 0 && (
                      <p
                        className="absolute damagePanel right-[8%] top-[20%] z-10 rounded-lg bg-red-400/80 px-2 py-1 text-center text-base font-semibold leading-tight text-white shadow"
                        role="status"
                      >
                        {gameStatus.simulationLog[gameStatus.simulationLog.length - 1]?.lastDamageDoneToEnemy} HP
                      </p>
                    )}
                    
                    
                    <PokemonSwapSprite
                      swapKey={activeIndex}
                      src={showPokebattlerSprites ? "https://static.pokebattler.com/assets/pokemon/128/" + allySprite : PoGoAPI.getShowdownSprite(config.attackers[activeIndex].pokemonId, true)}
                      fallbackSrc={"https://static.pokebattler.com/assets/pokemon/128/" + allySprite}
                      alt={PoGoAPI.getPokemonNamePB(config.attackers[activeIndex].pokemonId, config.allEnglishText)}
                      className={"pointer-events-none absolute bottom-[12%] left-[7%] h-40 w-40 sm:h-48 sm:w-48 " + allySpriteMovement}
                      spriteClassName="absolute inset-0 h-full w-full select-none object-contain drop-shadow-xl"
                      onDodgeAnimationEnd={() => setIsAllyDodging(false)}
                      style={{
                        filter: allySpriteFilter,
                        ...(gameStatus.allyActiveMove ? { animationDuration: getMoveAnimationDuration(gameStatus.allyActiveMove.move) } : {}),
                      }}
                    />
                    
                    <p className="text-xxs text-slate-400 px-4">{eventRef[0]} {isLegacyChallenge && <span className="text-xxs italic">(Legacy)</span>}</p>
                    {showKeybinds && (
                      <>
                      <p className="text-xs text-slate-400 px-4 pt-2">
                        {keybindText(keybinds!.dodgeRight)} or {keybindText(keybinds!.dodgeLeft)} to Dodge.
                      </p><p className="text-xs text-slate-400 px-4">
                        {keybindText(keybinds!.fastAttack)} to perform a fast attack.
                      </p></>
                    )}
                    {showHPPopups && gameStatus.simulationLog.length > 1 && gameStatus.simulationLog[gameStatus.simulationLog.length - 1]?.lastDamageReceivedFromEnemy != 0 && showDamageCounterEnemy && (
                      <p
                        className="absolute damagePanel  bottom-[38%] left-[45%] z-10 rounded-lg bg-red-400/80 px-2 py-1 text-center text-base font-semibold leading-tight text-white shadow"
                        role="status"
                      >
                        {gameStatus.simulationLog[gameStatus.simulationLog.length - 1]?.lastDamageReceivedFromEnemy} HP
                      </p>
                    )}
                    {allyChargedMoveMessage && (
                      <p
                        className="absolute bottom-[6%] left-4 z-10 w-2/3 rounded-lg bg-black/80 px-2 py-1 text-left text-base font-semibold leading-tight text-white shadow"
                        role="status"
                      >
                        {allyChargedMoveMessage}
                      </p>
                    )}
                    <div className="absolute bottom-[44%] left-[7%] w-52 text-xs font-semibold text-white drop-shadow-md">
                      <div className="mb-1 flex justify-between gap-2 text-[11px] font-semibold">
                        <span className="truncate">{PoGoAPI.getPokemonNamePB(config.attackers[activeIndex].pokemonId, config.allEnglishText)}</span>
                        {showHPValues && <span>{Math.max(0, gameStatus.allyPokemonMaxHealth[activeIndex] - gameStatus.allyPokemonDamage[activeIndex])} HP</span>}
                      </div>
                      <div className="h-3 overflow-hidden rounded-full bg-stone-300">
                        <div
                          className={`h-full ${getHealthColor(((gameStatus.allyPokemonMaxHealth[activeIndex] - gameStatus.allyPokemonDamage[activeIndex]) / gameStatus.allyPokemonMaxHealth[activeIndex]) * 100)}`}
                          style={{
                            width: `${Math.max(0, ((gameStatus.allyPokemonMaxHealth[activeIndex] - gameStatus.allyPokemonDamage[activeIndex]) / gameStatus.allyPokemonMaxHealth[activeIndex]) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>

                  </div>

                  <div className="raid-game-panel space-y-2 p-3">
                    <div className={`grid justify-items-center gap-2 ${config.secondChargedMoves[activeIndex] ? "grid-cols-2" : "grid-cols-1"}`}>
                      {[
                        { move: config.chargedMoves[activeIndex], action: "charged" },
                        ...(config.secondChargedMoves[activeIndex] ? [{ move: config.secondChargedMoves[activeIndex], action: "charged2" }] : []),
                      ].map(({ move, action }) => {
                        const energyCost = -move.energyDelta;
                        const segmentCount = energyCost === 33 ? 3 : energyCost === 50 ? 2 : 0;
                        const energy = gameStatus.allyEnergy[activeIndex];
                        const completedCharges = segmentCount > 0
                          ? Math.min(segmentCount, Math.floor(energy / energyCost))
                          : 0;
                        const chargeProgress = segmentCount > 0
                          ? completedCharges === segmentCount
                            ? 100
                            : ((energy - completedCharges * energyCost) / energyCost) * 100
                          : 0;

                        return (
                          <Button
                            key={action}
                            className={"relative aspect-square h-auto w-full max-w-[88px] overflow-hidden whitespace-normal px-2 text-xs text-white disabled:pointer-events-auto bg-zinc-950 hover:bg-opacity-80"}
                            data-no-fast
                            data-fast-fallback
                            disabled={
                              !running ||
                              gameStatus.allyCooldown > 0 ||
                              gameStatus.allyEnergy[activeIndex] < energyCost
                            }
                            onClick={() => sendAction(action)}
                          >
                            <span className="relative z-10">{getMoveName(move)}</span>
                            {segmentCount > 0 ? (
                              <>
                                <span
                                  className={"pointer-events-none absolute inset-0 z-0 " + getMoveTypeClass(move) + " transition-opacity"}
                                  style={{ opacity: completedCharges / segmentCount }}
                                  aria-hidden="true"
                                />
                                <span
                                  className={"pointer-events-none absolute inset-x-0 bottom-0 z-0 " + getMoveTypeClass(move) + " transition-[height]"}
                                  style={{ height: `${chargeProgress}%` }}
                                  aria-hidden="true"
                                />
                                <span className="pointer-events-none absolute right-1 top-1 z-10 rounded bg-black/60 px-1 text-[9px] leading-4 text-white">
                                  {completedCharges}/{segmentCount}
                                </span>
                                {showKeybinds && (
                                  <span className="pointer-events-none absolute left-1 top-1 z-10 rounded bg-black/60 px-1 text-[9px] leading-4 text-white">
                                    {action === "charged" ? keybindText(keybinds!.chargedAttack1) : keybindText(keybinds!.chargedAttack2)}
                                  </span>
                                )}
                              </>
                            ) : (
                              <>
                              <span
                                className={"pointer-events-none absolute inset-x-0 bottom-0 z-0 " + getMoveTypeClass(move) + " transition-[height]"}
                                style={{
                                  height: `${Math.max(0, Math.min(100, (energy / energyCost) * 100))}%`,
                                }}
                              />
                              {showKeybinds && (
                                  <span className="pointer-events-none absolute left-1 top-1 z-10 rounded bg-black/60 px-1 text-[9px] leading-4 text-white">
                                    {action === "charged" ? keybindText(keybinds!.chargedAttack1) : keybindText(keybinds!.chargedAttack2)}
                                  </span>
                                )}</>
                              
                              
                            )}
                          </Button>
                        );
                      })}
                    </div>
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-14 w-14 whitespace-normal rounded-lg border-stone-400 bg-amber-50 px-1 text-[10px] leading-tight text-stone-900 hover:bg-amber-100 hover:text-black"
                        data-no-fast
                        onClick={openPokemonWindow}
                      >
                        Pokémon {keybindText(keybinds!.openBattlePartyMenu)}
                      </Button>
                    </div>
                    <p className="text-center text-[11px] text-stone-300">Tap the battlefield to attack · Swipe sideways to dodge</p>
                    
                    <p className="absolute bottom-1 left-0 right-0 text-center text-[8px] text-stone-300">PokéChespin Realtime Raid Player</p>
                  </div>
                  {renderPokemonWindow && (
                    <div
                      className={`absolute inset-0 z-30 flex items-end justify-center bg-black/70 p-4 pb-2 ${isPokemonWindowClosing ? "battle-party-overlay-out pointer-events-none" : "battle-party-overlay-in"}`}
                    >
                      <div
                        className={`w-full rounded-2xl border border-gray-600 bg-gray-900 bg-opacity-70 p-3 text-white shadow-xl ${isPokemonWindowClosing ? "battle-party-menu-out" : "battle-party-menu-in"}`}
                        data-no-fast
                        role="dialog"
                        aria-modal="true"
                        aria-label="Pokémon party"
                        onAnimationEnd={(event) => {
                          if (isPokemonWindowClosing && event.animationName === "battle-party-slide-out") {
                            setRenderPokemonWindow(false);
                            setIsPokemonWindowClosing(false);
                          }
                        }}
                      >
                        <div className="mb-2 flex items-center justify-center">
                          <strong>Battle Party</strong>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {order.map((index) => 
                          {
                            const attacker = config.attackers[index];
                            return (
                            <Button
                              key={`${attacker.pokemonId}-${index}`}
                              variant="outline"
                              className={`relative h-auto min-w-0 flex-col gap-1 p-2 text-xs text-white ${index === activeIndex ? "border-gray-500 bg-gray-900" : "bg-gray-700"}`}
                              data-no-fast
                              disabled={
                                !running ||
                                gameStatus.allyCooldown > 0 ||
                                index === activeIndex ||
                                gameStatus.allyPokemonDamage[index] >= gameStatus.allyPokemonMaxHealth[index]
                              }
                              onClick={() => {
                                sendAction(`switch${index}`);
                                closePokemonWindow();
                              }}
                            >
                              <SpriteWithFallback
                                src={showPokebattlerSprites ? "https://static.pokebattler.com/assets/pokemon/128/" + PoGoAPI.getPokemonImageByID(attacker.pokemonId, config.imageLinks) : PoGoAPI.getShowdownSprite(attacker.pokemonId)}
                                fallbackSrc={"https://static.pokebattler.com/assets/pokemon/128/" + PoGoAPI.getPokemonImageByID(attacker.pokemonId, config.imageLinks)}
                                alt=""
                                draggable={false}
                                className="h-12 w-12 select-none object-contain"
                                style={{ filter: getShadowSpriteFilter(attacker.pokemonId) }}
                              />
                              <span className="w-full truncate">{PoGoAPI.getPokemonNamePB(attacker.pokemonId, config.allEnglishText)}</span>
                              {showHPValues && (
                                <span className="w-full text-center text-[10px]">
                                  {Math.max(0, gameStatus.allyPokemonMaxHealth[index] - gameStatus.allyPokemonDamage[index])} / {gameStatus.allyPokemonMaxHealth[index]} HP
                                </span>
                              )}
                              <span className="h-1.5 w-full overflow-hidden rounded-full bg-stone-300">
                                <span
                                  className={`block h-full ${getHealthColor(((gameStatus.allyPokemonMaxHealth[index] - gameStatus.allyPokemonDamage[index]) / gameStatus.allyPokemonMaxHealth[index]) * 100)}`}
                                  style={{
                                    width: `${Math.max(0, ((gameStatus.allyPokemonMaxHealth[index] - gameStatus.allyPokemonDamage[index]) / gameStatus.allyPokemonMaxHealth[index]) * 100)}%`,
                                  }}
                                />
                              </span>
                              {showKeybinds && (
                                <span className="absolute left-1 top-1 z-10 rounded bg-black/60 px-1 text-[9px] leading-4 text-white">
                                  {index === 0 ? keybindText(keybinds!.swapPokemonSlot1) :
                                   index === 1 ? keybindText(keybinds!.swapPokemonSlot2) :
                                   index === 2 ? keybindText(keybinds!.swapPokemonSlot3) :
                                   index === 3 ? keybindText(keybinds!.swapPokemonSlot4) :
                                   index === 4 ? keybindText(keybinds!.swapPokemonSlot5) :
                                   index === 5 ? keybindText(keybinds!.swapPokemonSlot6) : ""}
                                </span>
                              )}
                            </Button>
                          )})}
                        </div>
                        <Button
                          className="mx-auto mt-3 flex min-w-28 bg-amber-50 px-4 py-2 text-sm font-semibold text-stone-900 hover:bg-amber-100 hover:text-black"
                          variant="outline"
                          data-no-fast
                          onClick={closePokemonWindow}
                        >
                          Close
                        </Button>
                      </div>
                    </div>
                  )}
                  {!hasStartedRaid && (
                    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/50 p-4 backdrop-blur-[2px]">
                      {fullscreenError && (
                        <p className="text-center text-sm text-red-200" role="alert">
                          {fullscreenError}
                        </p>
                      )}
                      <Button
                        className="h-14 min-w-[10rem] px-8 text-lg shadow-xl"
                        data-no-fast
                        onClick={initializeSimulation}
                      >
                        Start raid {keybindText(keybinds!.fastAttack)}
                      </Button>
                      <Button
                        variant="outline"
                        className="border-stone-400 bg-amber-50 text-stone-900 hover:bg-amber-100"
                        data-no-fast
                        onClick={toggleGameFullscreen}
                      >
                        {fullscreenActive ? "Exit fullscreen" : "Fullscreen"}
                      </Button>
                    </div>
                  )}
                  {!running && hasStartedRaid && (
                    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-xl">
                      <p className="bg-black rounded-xl bg-background/60 px-4 py-2 text-lg font-semibold text-stone-300 backdrop-blur-[2px]">
                        Paused
                      </p>
                    </div>
                  )}
                  {gameStatus.isRelobby > 0 && (
                    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-xl">
                      <p className="bg-black rounded-xl bg-background/60 px-4 py-2 text-lg font-semibold text-stone-300 backdrop-blur-[2px]">
                        Relobbying...
                      </p>
                    </div>
                  )}
                  {gameStatus.enemyPokemonDamage >= gameStatus.enemyPokemonMaxHealth && (
                    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-xl">
                      <p className="bg-black rounded-xl bg-background/60 px-4 py-2 text-lg font-semibold text-stone-300 backdrop-blur-[2px]">
                        You win!
                      </p>
                    </div>
                  )}
                  {gameStatus.timeout && !(gameStatus.enemyPokemonDamage >= gameStatus.enemyPokemonMaxHealth) && (
                    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-xl">
                      <p className="bg-black rounded-xl bg-background/60 px-4 py-2 text-lg font-semibold text-stone-300 backdrop-blur-[2px]">
                        Timeout reached.
                      </p>
                    </div>
                  )}
                </ClickSparkWithProps>
                </div>
              ) : (
              <>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <Button
                    variant="outline"
                    className="min-w-24"
                    data-no-fast
                    onClick={() => sendAction("relobby")}
                    disabled={
                      !running ||
                      gameStatus.timer < 1 ||
                      gameStatus.simulationLog.length === 0
                    }
                  >
                    Relobby {keybindText(keybinds!.relobby)}
                  </Button>
                  <strong className="text-lg">{raidRemaining}s</strong>
                </div>

                <Separator className="my-2" />
                <p className="text-sm">{gameStatus.globalCurrentMessage?.message}</p>

                <div className="relative">
                  <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
                    <PokemonSwapSprite
                      swapKey={activeIndex}
                      src={showPokebattlerSprites ? "https://static.pokebattler.com/assets/pokemon/128/" + allySprite : PoGoAPI.getShowdownSprite(config.attackers[activeIndex].pokemonId)}
                      fallbackSrc={"https://static.pokebattler.com/assets/pokemon/128/" + allySprite}
                      alt=""
                      className={"absolute right-1/4 top-1/3 h-20 w-20 -translate-y-1/2 " + allySpriteMovement}
                      spriteClassName="absolute inset-0 h-full w-full select-none object-contain opacity-40"
                      onDodgeAnimationEnd={() => setIsAllyDodging(false)}
                      style={{
                        filter: allySpriteFilter,
                        ...(gameStatus.allyActiveMove ? { animationDuration: getMoveAnimationDuration(gameStatus.allyActiveMove.move) } : {}),
                      }}
                    />
                    <SpriteWithFallback
                      src={showPokebattlerSprites ? "https://static.pokebattler.com/assets/pokemon/128/" + enemySprite : PoGoAPI.getShowdownSprite(config.defender.pokemonId)}
                      fallbackSrc={"https://static.pokebattler.com/assets/pokemon/128/" + enemySprite}
                      alt=""
                      draggable={false}
                      className={"absolute right-1 top-1/3 h-20 w-20 -translate-y-1/2 select-none object-contain opacity-40 transition-transform duration-300 ease-out " + enemySpriteMovement}
                      style={gameStatus.enemyActiveMove && !gameStatus.enemyPrepPhase ? { animationDuration: getMoveAnimationDuration(gameStatus.enemyActiveMove.move) } : undefined}
                    />
                  </div>

                  <div className="relative z-10">
                    <div className="mt-2">
                      <div className="mb-1 flex justify-between text-xs">
                        <span>{PoGoAPI.getPokemonNamePB(config.defender.pokemonId, config.allEnglishText)}</span>
                          {showHPValues && (
                            <span>
                              {Math.max(0, gameStatus.enemyPokemonMaxHealth - gameStatus.enemyPokemonDamage)} / {gameStatus.enemyPokemonMaxHealth} HP
                            </span>
                          )}
                      </div>
                      <Progress
                        value={Math.max(0, ((gameStatus.enemyPokemonMaxHealth - gameStatus.enemyPokemonDamage) / gameStatus.enemyPokemonMaxHealth) * 100)}
                        color={getHealthColor(((gameStatus.enemyPokemonMaxHealth - gameStatus.enemyPokemonDamage) / gameStatus.enemyPokemonMaxHealth) * 100)}
                      />
                      <p className="mt-2 min-h-8 text-xs text-red-600">
                        {gameStatus.enemyCurrentMessage?.message}
                      </p>
                    </div>

                    <Separator className="my-3" />

                    <div>
                      <div className="mb-1 flex justify-between text-xs">
                        <span>{PoGoAPI.getPokemonNamePB(config.attackers[activeIndex].pokemonId, config.allEnglishText)}</span>
                        {showHPValues && (
                          <span>
                          {Math.max(0, gameStatus.allyPokemonMaxHealth[activeIndex] - gameStatus.allyPokemonDamage[activeIndex])} / {gameStatus.allyPokemonMaxHealth[activeIndex]} HP
                        </span>
                        )}
                      </div>
                      <Progress
                        value={Math.max(0, ((gameStatus.allyPokemonMaxHealth[activeIndex] - gameStatus.allyPokemonDamage[activeIndex]) / gameStatus.allyPokemonMaxHealth[activeIndex]) * 100)}
                        color={getHealthColor(((gameStatus.allyPokemonMaxHealth[activeIndex] - gameStatus.allyPokemonDamage[activeIndex]) / gameStatus.allyPokemonMaxHealth[activeIndex]) * 100)}
                      />
                      <div className="mt-1">
                        <Progress
                          value={Math.max(0, Math.min(100, gameStatus.allyEnergy[activeIndex]))}
                          color="bg-blue-500"
                          className="h-2"
                        />
                      </div>
                      <p className="mt-2 min-h-8 text-xs">
                        {getPlayerMessage(gameStatus.allyCurrentMessage?.message)}
                      </p>
                      <p className="text-xs">Energy: {gameStatus.allyEnergy[activeIndex]}/100</p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 rounded-xl border border-border bg-muted/30 p-2">
                  <div className="grid grid-cols-2 gap-2" data-no-fast>
                    <Button
                      className={"h-14 text-sm text-white disabled:pointer-events-auto " + getMoveTypeClass(config.quickMoves[activeIndex])}
                      disabled={!running || gameStatus.allyCooldown > 0}
                      onClick={() => sendAction("fast")}
                    >
                      {getMoveName(config.quickMoves[activeIndex])} {keybindText(keybinds!.fastAttack)}
                    </Button>
                    <Button
                      className="h-14 text-sm disabled:pointer-events-auto"
                      disabled={!running || gameStatus.allyCooldown > 0}
                      onClick={() => sendAction("dodge")}
                    >
                      Dodge {keybindText(keybinds!.dodgeRight)} / {keybindText(keybinds!.dodgeLeft)}
                    </Button>
                  </div>
                  <div
                    className="mt-2 grid gap-2"
                    style={{
                      gridTemplateColumns: config.secondChargedMoves[activeIndex]
                        ? "repeat(2, minmax(0, 1fr))"
                        : "minmax(0, 1fr)",
                    }}
                    data-no-fast
                  >
                    <Button
                      className={"h-14 text-sm text-white disabled:pointer-events-auto " + getMoveTypeClass(config.chargedMoves[activeIndex])}
                      data-fast-fallback
                      disabled={
                        !running ||
                        gameStatus.allyCooldown > 0 ||
                        gameStatus.allyEnergy[activeIndex] < -config.chargedMoves[activeIndex].energyDelta
                      }
                      onClick={() => sendAction("charged")}
                    >
                      {getMoveName(config.chargedMoves[activeIndex])} {keybindText(keybinds!.chargedAttack1)}
                    </Button>
                    {config.secondChargedMoves[activeIndex] ? (
                      <Button
                        className={"h-14 text-sm text-white disabled:pointer-events-auto " + getMoveTypeClass(config.secondChargedMoves[activeIndex])}
                        data-no-fast
                        data-fast-fallback
                        disabled={
                          !running ||
                          gameStatus.allyCooldown > 0 ||
                          gameStatus.allyEnergy[activeIndex] < -config.secondChargedMoves[activeIndex].energyDelta
                        }
                        onClick={() => sendAction("charged2")} 
                      >
                        {getMoveName(config.secondChargedMoves[activeIndex])} {keybindText(keybinds!.chargedAttack2)}
                      </Button>
                    ) : (
                      <div aria-hidden="true" />
                    )}
                  </div>
                </div>

                <div className="mt-5">
                  <div
                    className="grid w-full gap-1 sm:gap-2"
                    style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}
                    data-no-fast
                  >
                  {order.map((index) => 
                  {
                    const attacker = config.attackers[index];
                    return (
                    <Button
                      key={`${attacker.pokemonId}-${index}`}
                      variant={index === activeIndex ? "default" : "outline"}
                      className="h-24 min-w-0 flex-col justify-center px-1 py-1 disabled:pointer-events-auto sm:h-28 sm:px-2"
                      data-no-fast
                      disabled={
                        !running ||
                        gameStatus.allyCooldown > 0 ||
                        index === activeIndex ||
                        gameStatus.allyPokemonDamage[index] >= gameStatus.allyPokemonMaxHealth[index]
                      }
                      onClick={() => sendAction(`switch${index}`)}
                    >
                      <div className="flex w-full flex-col items-center">
                        {/* Pokemon sprite (Battle Party) */}
                        <SpriteWithFallback
                          src={showPokebattlerSprites ? "https://static.pokebattler.com/assets/pokemon/128/" + PoGoAPI.getPokemonImageByID(attacker.pokemonId, config.imageLinks) : PoGoAPI.getShowdownSprite(attacker.pokemonId)}
                          fallbackSrc={"https://static.pokebattler.com/assets/pokemon/128/" + PoGoAPI.getPokemonImageByID(attacker.pokemonId, config.imageLinks)}
                          alt=""
                          draggable={false}
                          className="h-12 w-12 select-none object-contain sm:h-16 sm:w-16"
                          style={{ filter: getShadowSpriteFilter(attacker.pokemonId) }}
                        />
                        <div className="mt-1 w-full relative">
                          <Progress
                            className="h-1.5 sm:h-2"
                            value={Math.max(0, ((gameStatus.allyPokemonMaxHealth[index] - gameStatus.allyPokemonDamage[index]) / gameStatus.allyPokemonMaxHealth[index]) * 100)}
                            color={getHealthColor(((gameStatus.allyPokemonMaxHealth[index] - gameStatus.allyPokemonDamage[index]) / gameStatus.allyPokemonMaxHealth[index]) * 100)}
                          />
                          <p className="mt-0.5 text-[9px] sm:text-[11px]">
                            {Math.max(0, gameStatus.allyPokemonMaxHealth[index] - gameStatus.allyPokemonDamage[index])}/{gameStatus.allyPokemonMaxHealth[index]}
                          </p>
                          <p className="absolute left-1 bottom-0 z-10 rounded bg-black/60 px-1 text-[9px] leading-4 text-white">
                            {keybindText(index === 0 ? keybinds!.swapPokemonSlot1 :
                              index === 1 ? keybinds!.swapPokemonSlot2 :
                              index === 2 ? keybinds!.swapPokemonSlot3 :
                              index === 3 ? keybinds!.swapPokemonSlot4 :
                              index === 4 ? keybinds!.swapPokemonSlot5 :
                              index === 5 ? keybinds!.swapPokemonSlot6 : "")}
                          </p>
                        </div>
                      </div>
                    </Button>
                  )}
                  )
                  }
                  </div>
                </div>

                <div className="mt-4 flex gap-2">
                  <Button
                    variant="outline"
                    data-no-fast
                    onClick={() => setRunning((current) => !current)}
                    disabled={
                      gameStatus.timeout ||
                      gameStatus.enemyPokemonDamage >= gameStatus.enemyPokemonMaxHealth
                    }
                  >
                    {running ? "Pause" : "Resume"} {keybindText(keybinds!.pause)}
                  </Button>
                </div>
              </>
              )
            )}
            
          </CardContent>
          {config && gameStatus && !hasStartedRaid && !gameStyle && (
            <div className="absolute inset-0 z-20 flex items-center justify-center rounded-xl bg-background/60 p-4 backdrop-blur-[2px]">
              <Button
                className="h-14 min-w-[10rem] px-12 py-2 text-lg shadow-xl"
                data-no-fast
                onClick={initializeSimulation}
              >
                Start raid
              </Button>
            </div>
          )}
          {!gameStyle && config && gameStatus && !running && hasStartedRaid && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-xl">
              <p className="bg-black rounded-xl bg-background/60 px-4 py-2 text-lg font-semibold text-stone-300 backdrop-blur-[2px]">
                Paused
              </p>
            </div>
          )}
          {!gameStyle && config && gameStatus && gameStatus.isRelobby > 0 && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-xl">
              <p className="bg-black rounded-xl bg-background/60 px-4 py-2 text-lg font-semibold text-stone-300 backdrop-blur-[2px]">
                Relobbying...
              </p>
            </div>
          )}
          {!gameStyle && config && gameStatus && gameStatus.enemyPokemonDamage >= gameStatus.enemyPokemonMaxHealth && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-xl">
              <p className="bg-black rounded-xl bg-background/60 px-4 py-2 text-lg font-semibold text-stone-300 backdrop-blur-[2px]">
                You win!
              </p>
            </div>
          )}
          {!gameStyle && config && gameStatus && gameStatus.timeout && !(gameStatus.enemyPokemonDamage >= gameStatus.enemyPokemonMaxHealth) && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-xl">
              <p className="bg-black rounded-xl bg-background/60 px-4 py-2 text-lg font-semibold text-stone-300 backdrop-blur-[2px]">
                Timeout reached.
              </p>
            </div>
          )}
        </Card>
      </div>
      <div className="container mx-auto max-w-3xl px-4 pb-10 items-center justify-center">
        <Card className="relative mt-4">
          <CardHeader>
            <CardTitle className="text-center text-sm font-semibold">Limited Challenge Completions</CardTitle>
          </CardHeader>
          <CardContent>
            {limitedRaidCompletions.length === 0 ? (
              <p className="text-center text-sm text-stone-400">No limited challenge completions recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {limitedRaidCompletions.map((completion, index) => (
                  <div key={index} className={"rounded-lg border border-border " + EventData.EventRefBgColor(completion.eventCode)[0] + " p-2 text-sm flex flex-col items-center"}>
                      <p className={"font-semibold italic " + EventData.EventRefBgColor(completion.eventCode)[1]}>{EventData.EventRefText(completion.eventCode)[0]}</p>
                      <p className={EventData.EventRefBgColor(completion.eventCode)[1]}>{PoGoAPI.getPokemonNamePB(completion.raidPokemonId, englishText)} ({PoGoAPI.formatWeatherName(completion.raidWeather)} / {completion.raidAdventureEffect == "none" ? "NAE" : completion.raidAdventureEffect}) - {PoGoAPI.formatMoveName(completion.raidFastMove)} / {PoGoAPI.formatMoveName(completion.raidCinematicMove)}</p>
                      <p className={"text-xs "+ EventData.EventRefBgColor(completion.eventCode)[2]}>{new Date(completion.dateRecorded).toLocaleString()}</p>
                      {EventData.EventRefOriginalContent(completion.eventCode)[0] ? 
                        <p className={"text-xs "+ EventData.EventRefBgColor(completion.eventCode)[2]}>Original Team: {EventData.EventRefOriginalContent(completion.eventCode)[0]} - <a href={EventData.EventRefOriginalContent(completion.eventCode)[1]} target="_blank" rel="noopener noreferrer" className={EventData.EventRefBgColor(completion.eventCode)[3]+" hover:underline"}>Watch Video</a></p>
                      :
                        <p className={"text-xs "+ EventData.EventRefBgColor(completion.eventCode)[2]}>Custom Team.</p>}
                      <p className={EventData.EventRefBgColor(completion.eventCode)[1]}>Play <a href={EventData.EventRefText(completion.eventCode)[2]} className={EventData.EventRefBgColor(completion.eventCode)[3]+" hover:underline"}>here</a>!</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      </ClickSparkWithProps>
    </>
  );
}
