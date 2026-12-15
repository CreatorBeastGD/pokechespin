"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ImgHTMLAttributes,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type TouchEvent as ReactTouchEvent,
} from "react";
import { PoGoAPI } from "../../lib/PoGoAPI";
import { GameStatus } from "./GameStatus";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Progress, SemiCircularProgress } from "./ui/progress";
import Topography from "./Topography";
import { ClickSparkWithProps } from "./calculate-button-turn-based-click-spark";
import { EnemyAnimationProgress } from "./enemy-animation-progress";

type SimulationPhase = "idle" | "battle" | "switch" | "max-select" | "max-animation" | "recovery" | "ended";
type DodgeDirection = "left" | "right" | "none";

type SpriteWithFallbackProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  src: string;
  fallbackSrc: string;
};

function SpriteWithFallback({ src, fallbackSrc, ...imageProps }: SpriteWithFallbackProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const displayedSrc = failedSrc === src ? fallbackSrc : src;

  useEffect(() => setFailedSrc(null), [src]);

  return (
    <img
      {...imageProps}
      src={displayedSrc}
      onError={() => {
        if (displayedSrc !== fallbackSrc) setFailedSrc(src);
      }}
    />
  );
}

type PokemonSwapSpriteProps = SpriteWithFallbackProps & {
  swapKey: number;
  className: string;
  spriteClassName: string;
};

type PokemonSpriteSnapshot = Pick<SpriteWithFallbackProps, "src" | "fallbackSrc" | "alt" | "style"> & {
  swapKey: number;
};

function PokemonSwapSprite({
  swapKey,
  className,
  spriteClassName,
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
    <div className={className} style={{ animationDuration }}>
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

const typeColors: Record<string, string> = {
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

export default function CalculateButtonRealtimeDynamax({
  attacker,
  defender,
  quickMove,
  chargedMove,
  secondChargedMove,
  largeAttack,
  targetAttack,
  attackerStats,
  defenderStats,
  raidMode,
  allEnglishText,
  maxMoves,
  weather,
  types,
  allMoves,
  imageLinks,
}: {
  attacker: any[];
  defender: any;
  quickMove: any[];
  chargedMove: any[];
  secondChargedMove: any[];
  largeAttack: any;
  targetAttack: any;
  attackerStats: any[][];
  defenderStats: any;
  raidMode: string;
  allEnglishText: any;
  maxMoves: any[][];
  weather: string;
  types: any;
  allMoves: any;
  imageLinks: any;
}) {
  const [gameStatus, setGameStatus] = useState<GameStatus | null>(null);
  const [phase, setPhaseState] = useState<SimulationPhase>("idle");
  const [phaseTime, setPhaseTimeState] = useState(0);
  const [dodgeDirection, setDodgeDirection] = useState<DodgeDirection>("none");
  const [running, setRunning] = useState(false);
  const [gameStyle, setGameStyle] = useState(true);
  const [showPokebattlerSprites, setShowPokebattlerSprites] = useState(true);
  const [topographyDisabled, setTopographyDisabled] = useState(false);
  const [showDodgeButton, setShowDodgeButton] = useState(true);
  const [showHPValues, setShowHPValues] = useState(true);
  const [showHPPopups, setShowHPPopups] = useState(true);
  const [showEnemyAnimationProgress, setShowEnemyAnimationProgress] = useState(false);
  const [allyAttackAnimationId, setAllyAttackAnimationId] = useState(0);
  const [partyMenuOpen, setPartyMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isImmersiveFullscreen, setIsImmersiveFullscreen] = useState(false);
  const [useCssFullscreenFallback, setUseCssFullscreenFallback] = useState(false);
  const [fullscreenError, setFullscreenError] = useState<string | null>(null);
  const gameStatusRef = useRef<GameStatus | null>(null);
  const phaseRef = useRef<SimulationPhase>("idle");
  const phaseTimeRef = useRef(0);
  const queuedAction = useRef<string | null>(null);
  const dodgeAnimationTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const allyAttackAnimationTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gameCardRef = useRef<HTMLDivElement>(null);
  const pointerStart = useRef<{ x: number; y: number; target: HTMLElement } | null>(null);
  const suppressSimulatorClick = useRef(false);

  const searchParams = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
  const customBossHP = Number(searchParams.get("custom_hp") || 10000);
  const customBossCPM = Number(searchParams.get("custom_cpm") || 1);
  const customBossAtkMult = Number(searchParams.get("custom_atk_mult") || 1);
  const customEnergyGainMult = Number(searchParams.get("custom_energy_gain_mult") || 1);
  const helperBonus = Number(searchParams.get("helper_bonus") || 0);
  const shroom = searchParams.get("shroom")?.split(",")[0] || "false";
  const advEffect = searchParams.get("adv_effect")?.split(",")[0] || "none";

  const setPhase = (value: SimulationPhase) => {
    phaseRef.current = value;
    setPhaseState(value);
  };

  const setPhaseTime = (value: number) => {
    phaseTimeRef.current = value;
    setPhaseTimeState(value);
  };

  const setStatus = (value: GameStatus | null) => {
    const previousDamageEventId = gameStatusRef.current?.allyDamageEventId ?? 0;
    const nextDamageEventId = value?.allyDamageEventId ?? 0;
    gameStatusRef.current = value;
    setGameStatus(value);
    if (nextDamageEventId === 0 || nextDamageEventId < previousDamageEventId) {
      if (allyAttackAnimationTimeout.current) clearTimeout(allyAttackAnimationTimeout.current);
      setAllyAttackAnimationId(0);
    } else if (nextDamageEventId > previousDamageEventId) {
      if (allyAttackAnimationTimeout.current) clearTimeout(allyAttackAnimationTimeout.current);
      setAllyAttackAnimationId(nextDamageEventId);
      allyAttackAnimationTimeout.current = setTimeout(() => setAllyAttackAnimationId(0), 500);
    }
  };

  const createInitialStatus = () =>
    PoGoAPI.RealTimeSimulatorAllyTurnDynamax(
      attacker,
      defender,
      quickMove,
      chargedMove,
      targetAttack,
      largeAttack,
      attackerStats,
      raidMode,
      maxMoves,
      shroom,
      weather,
      helperBonus,
      advEffect,
      customBossHP,
      customBossCPM,
      customBossAtkMult,
      customEnergyGainMult,
      "init",
      null,
      types,
      allMoves,
      secondChargedMove
    ) as GameStatus;

  const runAllyTurn = (order: string, currentStatus: GameStatus | null) => {
    if (!currentStatus) return null;
    const workingStatus = structuredClone(currentStatus);
    const result = PoGoAPI.RealTimeSimulatorAllyTurnDynamax(
      attacker,
      defender,
      quickMove,
      chargedMove,
      targetAttack,
      largeAttack,
      attackerStats,
      raidMode,
      maxMoves,
      shroom,
      weather,
      helperBonus,
      advEffect,
      customBossHP,
      customBossCPM,
      customBossAtkMult,
      customEnergyGainMult,
      order,
      workingStatus,
      types,
      allMoves,
      secondChargedMove
    );
    return result ? result as GameStatus : workingStatus;
  };

  const runTurn = (
    order: string,
    currentStatus = gameStatusRef.current,
    ignoreIncomingDamage = phaseRef.current === "max-animation" || (currentStatus?.maxEnergy ?? 0) >= 100,
  ) => {
    if (!currentStatus) return null;
    const allyStatus = runAllyTurn(order, currentStatus);
    if (!allyStatus) return null;
    const currentPhase = phaseRef.current;
    const freezeEnemy = currentPhase === "switch" ||
      currentPhase === "max-animation" ||
      allyStatus.maxEnergy >= 100;
    if (order.startsWith("switch") && allyStatus.allyCooldown > 0) {
      allyStatus.allyCooldown = Math.max(0, allyStatus.allyCooldown - 0.5);
    }
    const nextStatus = PoGoAPI.RealTimeSimulatorEnemyTurnDynamax(
      attacker,
      defender,
      quickMove,
      chargedMove,
      attackerStats,
      largeAttack,
      targetAttack,
      raidMode,
      maxMoves,
      shroom,
      weather,
      helperBonus,
      advEffect,
      customBossHP,
      customBossCPM,
      customBossAtkMult,
      structuredClone(allyStatus),
      types,
      allMoves,
      ignoreIncomingDamage,
      freezeEnemy
    ) as GameStatus;
    setStatus(nextStatus);
    return nextStatus;
  };

  const isFinished = (status: GameStatus) =>
    status.timeout ||
    status.activeAllyIndex >= attacker.length ||
    status.enemyPokemonDamage >= status.enemyPokemonMaxHealth;

  const useMaxMove = (order: "maxattack" | "maxbarrier" | "maxspirit") => {
    const nextStatus = runAllyTurn(order, gameStatusRef.current);
    if (!nextStatus) return;
    setStatus(nextStatus);
    setPhaseTime(4);
    setPhase("max-animation");
  };

  const startSimulation = () => {
    if (!defender || !largeAttack || !targetAttack || attacker.length !== 3 ||
        attacker.some((pokemon, index) => !pokemon || !quickMove[index] || !chargedMove[index])) return;

    const initialStatus = createInitialStatus();
    queuedAction.current = null;
    setStatus(initialStatus);
    setPhaseTime(0);
    setPhase("battle");
    setRunning(true);
    setPartyMenuOpen(false);
  };

  const switchPokemon = (index: number) => {
    const currentStatus = gameStatusRef.current;
    if (!running || phaseRef.current !== "switch" || !currentStatus || index === currentStatus.activeAllyIndex ||
        currentStatus.allyPokemonDamage[index] >= currentStatus.allyPokemonMaxHealth[index]) return;

    const nextStatus = runAllyTurn(`switch${index}`, currentStatus);
    if (!nextStatus) return;
    nextStatus.allyCooldown = 0;
    setStatus(nextStatus);
    setPhaseTime(5);
    setPhase("max-select");
    setPartyMenuOpen(false);
  };

  const isAllyAttackAnimating = !!gameStatus?.allyDamageEventId &&
    allyAttackAnimationId === gameStatus.allyDamageEventId;
  const isAllyAttackInProgress = !!gameStatus?.allyActiveMove || isAllyAttackAnimating;

  const queueBattleAction = (order: string) => {
    const currentPhase = phaseRef.current;
    const isDodge = order === "dodgeleft" || order === "dodgeright";
    const canDodge = currentPhase === "battle" || currentPhase === "switch";
    if (!running || !gameStatusRef.current || (isDodge ? !canDodge : currentPhase !== "battle")) return;
    if (gameStatusRef.current.allyCooldown > 0 || (isDodge && isAllyAttackInProgress)) return;
    if (queuedAction.current?.startsWith("switch") && !order.startsWith("switch")) return;
    queuedAction.current = order;
    if (order === "dodgeleft" || order === "dodgeright") {
      const direction = order === "dodgeleft" ? "left" : "right";
      setDodgeDirection(direction);
      if (dodgeAnimationTimeout.current) clearTimeout(dodgeAnimationTimeout.current);
      dodgeAnimationTimeout.current = setTimeout(() => setDodgeDirection("none"), 2000);
    }
  };

  const queueDefaultFastAttack = () => {
    if (!running || phaseRef.current !== "battle" || !gameStatusRef.current) return;
    queuedAction.current = "fast";
  };

  useEffect(() => {
    if (!running || phase === "idle" || phase === "ended") return;

    const interval = setInterval(() => {
      const currentPhase = phaseRef.current;

      if (currentPhase === "battle" || currentPhase === "switch" || currentPhase === "max-animation") {
        const currentStatus = gameStatusRef.current;
        if (!currentStatus) return;
        if (currentPhase !== "battle" && queuedAction.current === "fast") {
          queuedAction.current = null;
        }
        const wasMaxReady = currentPhase === "battle" && currentStatus.maxPhaseCounter === 0;
        const deferFastAttack = currentPhase === "battle" &&
          queuedAction.current === "fast" &&
          currentStatus.allyCooldown > 0;
        const order = deferFastAttack ? "wait" : queuedAction.current || "wait";
        if (!deferFastAttack) queuedAction.current = null;
        const nextStatus = runTurn(order, currentStatus);
        if (!nextStatus) return;

        if (wasMaxReady && nextStatus.maxPhaseCounter === 4) {
          queuedAction.current = null;
          nextStatus.maxPhaseCounter = 3;
          nextStatus.enemyActiveMove = null;
          nextStatus.enemyCooldown = 0;
          nextStatus.enemyPrepPhase = false;
          nextStatus.targetDodgeWindow = false;
          nextStatus.allyDodgeTurn = 0;
          nextStatus.damageReduction = 1;
          nextStatus.enemyCurrentMessage = {
            message: "",
            damage: 0,
            duration: 0,
            color: "#575757"
          };
          setStatus(nextStatus);
          setPhaseTime(4);
          setPhase("switch");
          return;
        }

        if (isFinished(nextStatus) && currentPhase !== "max-animation") {
          queuedAction.current = null;
          setPhase("ended");
          setRunning(false);
          return;
        }

        if (currentPhase === "switch") {
          const nextTime = Math.max(0, phaseTimeRef.current - 0.5);
          setPhaseTime(nextTime);
          if (nextTime === 0) {
            setPhaseTime(5);
            setPhase("max-select");
          }
        } else if (currentPhase === "max-animation") {
          const nextTime = Math.max(0, phaseTimeRef.current - 0.5);
          setPhaseTime(nextTime);
          if (nextTime === 0) {
            if (isFinished(nextStatus)) {
              setPhase("ended");
              setRunning(false);
            } else if (nextStatus.maxPhaseCounter === 0) {
              setPhaseTime(1);
              setPhase("recovery");
            } else {
              setPhaseTime(5);
              setPhase("max-select");
            }
          }
        }
        return;
      }

      if (currentPhase === "max-select") {
        const nextTime = Math.max(0, phaseTimeRef.current - 0.5);
        setPhaseTime(nextTime);
        if (nextTime === 0) useMaxMove("maxattack");
      } else if (currentPhase === "recovery") {
        const nextTime = Math.max(0, phaseTimeRef.current - 0.5);
        setPhaseTime(nextTime);
        if (nextTime === 0) setPhase("battle");
      }
    }, 500);

    return () => clearInterval(interval);
  }, [phase, attacker, defender, quickMove, chargedMove, secondChargedMove, largeAttack,
    targetAttack, attackerStats, defenderStats, raidMode, maxMoves, weather, types, allMoves, running]);

  useEffect(() => {
    const storedGameStyle = localStorage.getItem("raidGameStyle");
    setGameStyle(storedGameStyle === null ? true : storedGameStyle === "true");
    setShowPokebattlerSprites(localStorage.getItem("showPokebattlerSprites") !== "false");
    setTopographyDisabled(localStorage.getItem("raidGameTopographyDisabled") === "true");
    setShowDodgeButton(localStorage.getItem("raidGameShowDodgeButton") !== "false");
    setShowHPValues(localStorage.getItem("showHPOnSoloRaid") !== "false");
    setShowHPPopups(localStorage.getItem("raidGameHPValues") !== "false");
    setShowEnemyAnimationProgress(localStorage.getItem("raidGameEnemyAnimationDuration") === "true");
    setUseCssFullscreenFallback(localStorage.getItem("raidGameUseCssFullscreenFallback") === "true");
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

  useEffect(() => () => {
    if (dodgeAnimationTimeout.current) clearTimeout(dodgeAnimationTimeout.current);
    if (allyAttackAnimationTimeout.current) clearTimeout(allyAttackAnimationTimeout.current);
  }, []);

  useEffect(() => {
    setPhase("idle");
    setPhaseTime(0);
    setRunning(false);
    setStatus(createInitialStatus());
    queuedAction.current = null;
  }, [
    attacker,
    defender,
    quickMove,
    chargedMove,
    secondChargedMove,
    largeAttack,
    targetAttack,
    attackerStats,
    raidMode,
    maxMoves,
    weather,
    types,
    allMoves,
  ]);

  const activeIndex = gameStatus?.activeAllyIndex ?? 0;
  const activePokemon = attacker[activeIndex];
  const activeQuickMove = quickMove[activeIndex];
  const bonusMaxMoveLevel = advEffect === "cannon" &&
    activePokemon?.pokemonId !== "ZACIAN_CROWNED_SWORD_FORM" &&
    activePokemon?.pokemonId !== "ZAMAZENTA_CROWNED_SHIELD_FORM" ? 1 : 0;
  const spriteFor = (pokemonId?: string) => {
    if (!pokemonId || !imageLinks) return "";
    const filename = PoGoAPI.getPokemonImageByID(pokemonId, imageLinks);
    return filename ? `https://static.pokebattler.com/assets/pokemon/128/${filename}` : "";
  };
  const allySprite = useMemo(() => spriteFor(activePokemon?.pokemonId), [activePokemon?.pokemonId, imageLinks]);
  const enemySprite = useMemo(() => spriteFor(defender?.pokemonId), [defender?.pokemonId, imageLinks]);
  const allySpriteSource = showPokebattlerSprites
    ? allySprite
    : PoGoAPI.getShowdownSprite(activePokemon?.pokemonId || "", true);
  const enemySpriteSource = showPokebattlerSprites
    ? enemySprite
    : PoGoAPI.getShowdownSprite(defender?.pokemonId || "");
  const enemyMoveHitAtRealTime = useMemo(() => {
    if (!running || phase !== "battle" || !gameStatus?.enemyActiveMove || gameStatus.enemyPrepPhase) return 0;
    return PoGoAPI.getTimeSeconds() + Math.max(0, gameStatus.enemyCooldown);
  }, [gameStatus, phase, running]);
  const bossType = PoGoAPI.formatTypeName(defender?.type || "").toLowerCase();
  const topographyColor = typeColors[bossType] || "#4fff60";
  const topographySecondColor = defender?.type2
    ? typeColors[PoGoAPI.formatTypeName(defender.type2).toLowerCase()]
    : undefined;
  const getMoveAnimationDuration = (move: any) => {
    const durationMs = Number(move?.durationMs);
    const normalizedDurationMs = Number.isFinite(durationMs) && durationMs > 0
      ? Math.ceil(durationMs / 500) * 500
      : 1000;
    return `${normalizedDurationMs / 2}ms`;
  };
  const maxPhaseVisual = phase === "switch" || phase === "max-select" || phase === "max-animation" || phase === "recovery";
  const enemySpriteMovement = maxPhaseVisual
    ? "translate-x-0 scale-100"
    : gameStatus?.enemyCurrentMessage?.damage
      ? "-translate-x-8 scale-110"
      : gameStatus?.enemyActiveMove && !gameStatus.enemyPrepPhase
        ? "raid-enemy-attacking"
        : "translate-x-0 scale-100";
  const allySpriteMovement = dodgeDirection !== "none"
    ? "pokemon-ally-dodging"
    : phase === "max-animation" ||
      gameStatus?.allyActiveMove ||
      (allyAttackAnimationId > 0 && allyAttackAnimationId === gameStatus?.allyDamageEventId)
        ? "raid-ally-attacking"
        : gameStatus?.allyCurrentMessage?.damage
          ? "translate-x-8 scale-110"
          : "translate-x-0 scale-100";
  const getHealthColor = (percent: number) =>
    percent > 50 ? "bg-green-500" : percent > 20 ? "bg-yellow-500" : "bg-red-500";
  const getBattleMessage = (message?: string | null) => {
    if (!message || message === "Battle started!" || message === "Target move being prepared...") return null;
    return message.replace(/\s+for [\d,.]+ damage!/i, "!");
  };
  const allyBattleMessage = phase === "battle"
    ? gameStatus?.allyActiveMove?.isCharged
      ? `Your Pokémon is using ${PoGoAPI.formatMoveName(gameStatus.allyActiveMove.move.moveId)}`
      : gameStatus?.allyDodgeTurn && gameStatus.enemyActiveMove?.isTarget
        ? "Dodged!"
        : null
    : null;
  const maxAttack = activePokemon && activeQuickMove
    ? PoGoAPI.getDynamaxAttack(activePokemon.pokemonId, activeQuickMove.type, allMoves, maxMoves[activeIndex]?.[0], activeQuickMove.moveId)
    : null;
  const hasMaxGuard = (maxMoves[activeIndex]?.[1] || 0) + bonusMaxMoveLevel > 0;
  const hasMaxSpirit = (maxMoves[activeIndex]?.[2] || 0) + bonusMaxMoveLevel > 0;
  const shieldCount = Math.ceil((gameStatus?.allyPokemonShields[activeIndex] || 0) / 20);
  const fullscreenActive = isFullscreen || isImmersiveFullscreen;
  const bossHealthPercent = gameStatus && gameStatus.enemyPokemonMaxHealth > 0
    ? Math.max(0, Math.ceil(((gameStatus.enemyPokemonMaxHealth - gameStatus.enemyPokemonDamage) /
      gameStatus.enemyPokemonMaxHealth) * 100))
    : 0;
  const bossHealthColor = bossHealthPercent > 50
    ? "bg-green-500"
    : bossHealthPercent > 25
      ? "bg-yellow-500"
      : "bg-red-500";
  const getMoveTypeClass = (move: any) =>
    `type-${String(move?.type ?? "normal").replace("POKEMON_TYPE_", "").toLowerCase()}`;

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
      } catch (error) {
        setFullscreenError(error instanceof Error ? error.message : "Could not exit fullscreen mode.");
      }
      return;
    }

    if (useCssFullscreenFallback || !document.fullscreenEnabled || typeof card.requestFullscreen !== "function") {
      setIsImmersiveFullscreen(true);
      setFullscreenError(null);
      return;
    }

    try {
      await card.requestFullscreen();
      setFullscreenError(null);
    } catch (error) {
      console.warn("Native fullscreen request failed; using the CSS fallback.", error);
      setIsImmersiveFullscreen(true);
      setFullscreenError(null);
    }
  };

  const startSimulatorGesture = (x: number, y: number, target: EventTarget | null) => {
    suppressSimulatorClick.current = false;
    pointerStart.current = { x, y, target: target as HTMLElement };
  };

  const handlePagePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return;
    startSimulatorGesture(event.clientX, event.clientY, event.target);
  };

  const handlePageTouchStart = (event: ReactTouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 1) {
      pointerStart.current = null;
      return;
    }
    const touch = event.touches[0];
    startSimulatorGesture(touch.clientX, touch.clientY, event.target);
  };

  const handlePagePointerCancel = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "touch") pointerStart.current = null;
  };

  const handlePageTouchCancel = () => {
    pointerStart.current = null;
  };

  const handleSimulatorClickCapture = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!suppressSimulatorClick.current || event.detail === 0) return;
    suppressSimulatorClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  const finishSimulatorGesture = (x: number, y: number, releaseTarget: EventTarget | null) => {
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start || partyMenuOpen) return;

    const deltaX = x - start.x;
    const deltaY = y - start.y;
    const target = start.target;
    const endTarget = releaseTarget as HTMLElement;
    const isHorizontalSwipe = Math.abs(deltaX) >= 45 && Math.abs(deltaX) > Math.abs(deltaY);
    if (isHorizontalSwipe) {
      queueBattleAction(deltaX < 0 ? "dodgeleft" : "dodgeright");
      suppressSimulatorClick.current = true;
      window.setTimeout(() => {
        suppressSimulatorClick.current = false;
      }, 0);
      return;
    }

    const blockedButton = endTarget.closest("button") as HTMLButtonElement | null;
    if (blockedButton?.disabled && endTarget.closest("[data-fast-fallback]")) {
      if (gameStatusRef.current?.allyCooldown === 0) queueBattleAction("fast");
      return;
    }

    if (blockedButton?.disabled) {
      if (!blockedButton.hasAttribute("data-no-fast") && gameStatusRef.current?.allyCooldown === 0) {
        queueBattleAction("fast");
      }
      return;
    }

    const startedOnControl = target.closest("button, a, input, select, textarea");
    const endedOnControl = endTarget.closest("button, a, input, select, textarea");
    const startedNoFast = target.closest("[data-no-fast]");
    const endedNoFast = endTarget.closest("[data-no-fast]");
    if (startedOnControl || endedOnControl || startedNoFast || endedNoFast) return;
    if (phaseRef.current === "battle" && gameStatusRef.current?.allyCooldown === 0) {
      queueBattleAction("fast");
    }
  };

  const handlePagePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") return;
    finishSimulatorGesture(event.clientX, event.clientY, event.target);
  };

  const handlePageTouchEnd = (event: ReactTouchEvent<HTMLDivElement>) => {
    const touch = event.changedTouches[0];
    if (touch) finishSimulatorGesture(touch.clientX, touch.clientY, event.target);
  };

  const toggleSetting = (key: string, value: boolean, update: (next: boolean) => void) => {
    update(value);
    localStorage.setItem(key, value.toString());
  };

  return (
    <>
      <Card className="mt-4">
        <CardHeader>
          <CardTitle>Real-time Max Battle display</CardTitle>
          <CardDescription>Choose the same Game UI and Pokémon sprite styles available in the raid player.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-1 rounded-lg border border-border p-1" aria-label="Battle interface">
            <Button
              type="button"
              size="sm"
              variant={!gameStyle ? "default" : "ghost"}
              aria-pressed={!gameStyle}
              onClick={() => toggleSetting("raidGameStyle", false, setGameStyle)}
            >
              Classic UI
            </Button>
            <Button
              type="button"
              size="sm"
              variant={gameStyle ? "default" : "ghost"}
              aria-pressed={gameStyle}
              onClick={() => toggleSetting("raidGameStyle", true, setGameStyle)}
            >
              Game UI
            </Button>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button
              variant="outline"
              onClick={() => toggleSetting("showPokebattlerSprites", !showPokebattlerSprites, setShowPokebattlerSprites)}
            >
              {showPokebattlerSprites ? "Show Pokémon Showdown Sprites" : "Show Pokémon GO Sprites"}
            </Button>
            {gameStyle && (
              <>
                <Button
                  variant="outline"
                  aria-pressed={useCssFullscreenFallback}
                  onClick={() => toggleSetting("raidGameUseCssFullscreenFallback", !useCssFullscreenFallback, setUseCssFullscreenFallback)}
                >
                  CSS fullscreen fallback (iOS): {useCssFullscreenFallback ? "ON" : "OFF"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => toggleSetting("raidGameTopographyDisabled", !topographyDisabled, setTopographyDisabled)}
                >
                  {topographyDisabled ? "Enable Background" : "Disable Background"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => toggleSetting("raidGameShowDodgeButton", !showDodgeButton, setShowDodgeButton)}
                >
                  {showDodgeButton ? "Hide Dodge Button" : "Show Dodge Button"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => toggleSetting("raidGameEnemyAnimationDuration", !showEnemyAnimationProgress, setShowEnemyAnimationProgress)}
                >
                  {showEnemyAnimationProgress ? "Hide Enemy Animation Progress" : "Show Enemy Animation Progress"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => toggleSetting("showHPOnSoloRaid", !showHPValues, setShowHPValues)}
                >
                  {showHPValues ? "Hide HP Values" : "Show HP Values"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => toggleSetting("raidGameHPValues", !showHPPopups, setShowHPPopups)}
                >
                  {showHPPopups ? "Hide HP Popups" : "Show HP Popups"}
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {gameStyle && (
        <div
          ref={gameCardRef}
          className={`raid-game-background relative mx-auto ${fullscreenActive ? "" : "mt-4"} w-full max-w-[430px] select-none overflow-hidden rounded-3xl border border-stone-600 text-white shadow-xl ${isImmersiveFullscreen ? "raid-game-background--immersive" : ""}`}
          style={{ touchAction: isImmersiveFullscreen ? "none" : "pan-y", backgroundColor: topographyColor }}
          onClickCapture={handleSimulatorClickCapture}
          onPointerDown={handlePagePointerDown}
          onPointerUp={handlePagePointerUp}
          onPointerCancel={handlePagePointerCancel}
          onTouchStart={handlePageTouchStart}
          onTouchEnd={handlePageTouchEnd}
          onTouchCancel={handlePageTouchCancel}
        >
          <ClickSparkWithProps
            sparkColor="#fff"
            shape="dot"
            sparkCount={1000}
            sparkSize={18}
            sparkRadius={40}
            duration={500}
            randomness={0}
            className="raid-game-spark-layer relative z-10"
            disabled={false}
          >
            <div
              className="raid-game-topography pointer-events-none absolute inset-0 z-0"
              aria-hidden="true"
              style={{ backgroundColor: topographyDisabled ? `${topographyColor}20` : undefined }}
            >
              {!topographyDisabled && (
                <Topography
                  color={topographyColor}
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
                    backgroundColor: topographySecondColor ? `${topographySecondColor}10` : undefined,
                  }}
                />
              )}
            </div>
            <div className="raid-game-panel min-h-[212px] px-4 pb-3 pt-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{PoGoAPI.getPokemonNamePB(defender.pokemonId, allEnglishText)}</p>
                  <p className="text-xs text-stone-300">
                    {raidMode.includes("t5") ? "Tier 5" : raidMode.includes("t6") ? "Tier 6" : "Max"} Max Boss
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-stone-400 bg-amber-50 px-2 text-stone-900 hover:bg-amber-100 hover:text-black"
                    data-no-fast
                    onClick={startSimulation}
                  >
                    Restart
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-stone-400 bg-amber-50 px-2 text-stone-900 hover:bg-amber-100 hover:text-black"
                    data-no-fast
                    onClick={toggleGameFullscreen}
                  >
                    {fullscreenActive ? "Exit" : "Fullscreen"}
                  </Button>
                </div>
              </div>
              <div className="relative h-3 overflow-hidden rounded-full bg-stone-300">
                <div
                  className={`relative z-10 h-full transition-[width,background-color] ${bossHealthColor}`}
                  style={{ width: `${bossHealthPercent}%` }}
                />
              </div>
              <div className="mt-1 flex items-center justify-between text-[9px] text-stone-300">
                <span>MAX METER</span>
                <span>{Math.floor(gameStatus?.maxEnergy || 0)} / 100</span>
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-stone-600">
                <div className="h-full bg-rose-600 transition-[width]" style={{ width: `${Math.min(100, gameStatus?.maxEnergy || 0)}%` }} />
              </div>
              <div className="mt-1 flex items-center justify-between gap-2">
                <div className="flex flex-col items-start gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-14 w-14 whitespace-normal rounded-lg border-stone-400 bg-amber-50 px-1 text-[10px] leading-tight text-stone-900 hover:bg-amber-100 hover:text-black"
                    data-no-fast
                    disabled={phase === "idle" || phase === "ended" || gameStatus?.timeout || (gameStatus?.enemyPokemonDamage ?? 0) >= (gameStatus?.enemyPokemonMaxHealth || 0)}
                    onClick={() => setRunning((current) => !current)}
                  >
                    {running || phase === "idle" ? "Pause" : "Resume"}
                  </Button>
                </div>
                <div className="flex max-w-[58%] flex-col items-end gap-1">
                  {showHPValues && gameStatus && (
                    <span className="rounded-full bg-amber-50/90 px-3 py-1 text-xs font-semibold text-stone-800">
                      {Math.max(0, gameStatus.enemyPokemonMaxHealth - gameStatus.enemyPokemonDamage)} / {gameStatus.enemyPokemonMaxHealth} HP
                    </span>
                  )}
                  {phase !== "idle" && gameStatus?.globalCurrentMessage?.message && (
                    <p className="text-right text-[10px] leading-tight text-stone-300">{gameStatus.globalCurrentMessage.message}</p>
                  )}
                  <p className="text-right text-[10px] leading-tight text-stone-300">
                    DPS: {gameStatus && gameStatus.timer > 0
                      ? (gameStatus.enemyPokemonDamage / gameStatus.timer).toFixed(2)
                      : "0.00"}
                  </p>
                </div>
              </div>
              {fullscreenError && <p className="mt-2 text-xs text-red-200" role="alert">{fullscreenError}</p>}
            </div>

            <div
              className="raid-game-stage relative h-[min(58vh,520px)] min-h-[390px] overflow-hidden"
              style={{ touchAction: "pan-y" }}
              aria-label="Max Battle battlefield: tap to attack or swipe sideways to dodge"
            >
              <div className="absolute left-1/2 top-[42%] h-10 w-44 -translate-x-1/2 rounded-[50%] bg-stone-800/20 blur-sm" />
              {phase === "battle" && getBattleMessage(gameStatus?.enemyCurrentMessage?.message) && (
                <p className="absolute right-4 top-[36%] z-10 w-2/3 rounded-lg bg-black/80 px-2 py-1 text-right text-sm font-semibold leading-tight text-white shadow">
                  {getBattleMessage(gameStatus?.enemyCurrentMessage?.message)}
                </p>
              )}
              {showEnemyAnimationProgress && !maxPhaseVisual && gameStatus?.enemyActiveMove && !gameStatus.enemyPrepPhase && (
                <EnemyAnimationProgress
                  className="transition-none absolute right-[8%] top-[10%] z-10 h-2 w-36 rounded-full bg-white-300"
                  hitAtRealTime={enemyMoveHitAtRealTime}
                  durationMs={gameStatus.enemyActiveMove.move.durationMs}
                  running={running}
                  typeClass={getMoveTypeClass(gameStatus.enemyActiveMove.move)}
                />
              )}
              {showDodgeButton && (
                <>
                  <Button
                    className="absolute left-4 top-1/2 z-10 h-16 w-16 -translate-y-1/2 rounded-lg border border-amber-800 bg-amber-700 p-1 text-[10px] text-white hover:bg-amber-800"
                    data-no-fast
                    aria-label="Dodge left"
                    disabled={!running ||
                      (phase !== "battle" && phase !== "switch") ||
                      (gameStatus?.allyCooldown ?? 0) > 0 ||
                      isAllyAttackInProgress}
                    onClick={() => queueBattleAction("dodgeleft")}
                  >
                    Dodge ←
                  </Button>
                  <Button
                    className="absolute right-4 top-1/2 z-10 h-16 w-16 -translate-y-1/2 rounded-lg border border-amber-800 bg-amber-700 p-1 text-[10px] text-white hover:bg-amber-800"
                    data-no-fast
                    aria-label="Dodge right"
                    disabled={!running ||
                      (phase !== "battle" && phase !== "switch") ||
                      (gameStatus?.allyCooldown ?? 0) > 0 ||
                      isAllyAttackInProgress}
                    onClick={() => queueBattleAction("dodgeright")}
                  >
                    Dodge →
                  </Button>
                </>
              )}
              {gameStatus && gameStatus.spawnedOrb.location !== "none" && gameStatus.spawnedOrb.timeLeft > 0 && (
                <div className={`absolute top-[38%] z-10 rounded-full border-2 border-red-300 bg-red-600/90 px-3 py-2 text-xs font-bold shadow-lg ${gameStatus.spawnedOrb.location === "left" ? "left-4" : "right-4"}`}>
                  MAX ORB
                </div>
              )}
              {gameStatus?.targetDodgeWindow && gameStatus.enemyActiveMove?.isTarget && (
                <p className="absolute bottom-[56%] left-[12%] z-20 rounded-lg bg-red-600 px-3 py-1 text-sm font-black text-white shadow-lg animate-bounce">
                  DODGE!
                </p>
              )}
              {enemySpriteSource && (
                <SpriteWithFallback
                  src={enemySpriteSource}
                  fallbackSrc={enemySprite}
                  alt={PoGoAPI.getPokemonNamePB(defender.pokemonId, allEnglishText)}
                  draggable={false}
                  className={`pointer-events-none absolute right-[8%] top-[2%] h-36 w-36 select-none object-contain drop-shadow-lg sm:h-44 sm:w-44 ${enemySpriteMovement}`}
                  style={gameStatus?.enemyActiveMove && !gameStatus.enemyPrepPhase
                    ? { animationDuration: getMoveAnimationDuration(gameStatus.enemyActiveMove.move) }
                    : undefined}
                />
              )}
              {activePokemon && allySpriteSource && (
                <div
                  className={`pointer-events-none absolute bottom-[12%] left-[7%] transition-transform duration-300 ${allySpriteMovement}`}
                  style={{
                    transform: dodgeDirection === "left"
                      ? "translateX(-72px)"
                      : dodgeDirection === "right" ? "translateX(72px)" : undefined,
                    ...(dodgeDirection !== "none"
                      ? { animationDuration: "350ms" }
                      : gameStatus?.allyActiveMove
                        ? { animationDuration: getMoveAnimationDuration(gameStatus.allyActiveMove.move) }
                        : allyAttackAnimationId > 0 && phase !== "max-animation"
                          ? { animationDuration: getMoveAnimationDuration(activeQuickMove) }
                        : {}),
                  }}
                >
                  <PokemonSwapSprite
                    swapKey={activeIndex}
                    src={allySpriteSource}
                    fallbackSrc={allySprite}
                    alt={PoGoAPI.getPokemonNamePB(activePokemon.pokemonId, allEnglishText)}
                    draggable={false}
                    className="relative h-40 w-40 select-none sm:h-48 sm:w-48"
                    spriteClassName="absolute inset-0 h-full w-full object-contain drop-shadow-xl"
                  />
                </div>
              )}
              {gameStatus && activePokemon && (
                <div className="absolute bottom-[44%] left-[7%] z-10 w-52 text-xs font-semibold text-white drop-shadow-md">
                  <div className="mb-1 flex justify-between gap-2 text-[11px]">
                    <span className="truncate">{PoGoAPI.getPokemonNamePB(activePokemon.pokemonId, allEnglishText)}</span>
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
                  {shieldCount > 0 && (
                    <div className="mt-1 flex justify-end gap-0.5" aria-label={`${shieldCount} Max Guard shields`}>
                      {Array.from({ length: shieldCount }, (_, index) => (
                        <span key={index} className="text-xs text-sky-300" title="Max Guard">◆</span>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {allyBattleMessage && (
                <p className="absolute bottom-[18%] left-4 z-10 w-1/2 rounded-lg bg-black/80 px-2 py-1 text-left text-sm font-semibold leading-tight text-white shadow">
                  {allyBattleMessage}
                </p>
              )}
              {showHPPopups && gameStatus?.allyCurrentMessage?.damage !== undefined && gameStatus.allyCurrentMessage.damage > 0 && (
                <p key={`ally-damage-${gameStatus.allyDamageEventId}`} className="damagePanel absolute right-[12%] top-[22%] z-10 rounded-lg bg-red-400/80 px-2 py-1 text-center text-base font-semibold text-white shadow">
                  {gameStatus.allyCurrentMessage.damage} HP
                </p>
              )}
              {showHPPopups && gameStatus?.enemyCurrentMessage?.damage !== undefined && gameStatus.enemyCurrentMessage.damage > 0 && (
                <p key={`enemy-damage-${gameStatus.enemyDamageEventId}`} className="damagePanel absolute bottom-[28%] left-[12%] z-10 rounded-lg bg-red-400/80 px-2 py-1 text-center text-base font-semibold text-white shadow">
                  {gameStatus.enemyCurrentMessage.damage} HP
                </p>
              )}
              {(phase === "max-animation" || phase === "recovery") && (
                <p className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-xl bg-black/80 px-4 py-2 text-center text-lg font-semibold text-white">
                  {phase === "max-animation" ? "Max move" : "Max phase complete"}
                </p>
              )}
            </div>
            {gameStatus && (
              <div className={`raid-game-panel space-y-2 p-3`}>
                <div className={`grid justify-items-center gap-2 ${secondChargedMove[activeIndex] ? "grid-cols-2" : "grid-cols-1"}`}>
                  {[
                    { move: chargedMove[activeIndex], action: "charged" },
                    ...(secondChargedMove[activeIndex]
                      ? [{ move: secondChargedMove[activeIndex], action: "charged2" }]
                      : []),
                  ].map(({ move, action }) => {
                    const energyCost = Math.max(1, -(move.energyDelta || 0));
                    const energy = gameStatus.allyEnergy[activeIndex];
                    const segmentCount = energyCost === 33 ? 3 : energyCost === 50 ? 2 : 0;
                    const completedCharges = segmentCount > 0
                      ? Math.min(segmentCount, Math.floor(energy / energyCost))
                      : 0;
                    const chargeProgress = segmentCount > 0
                      ? completedCharges === segmentCount
                        ? 100
                        : ((energy - completedCharges * energyCost) / energyCost) * 100
                      : Math.max(0, Math.min(100, (energy / energyCost) * 100));

                    return (
                      <Button
                        key={action}
                        className="relative aspect-square h-auto w-full max-w-[88px] overflow-hidden whitespace-normal bg-zinc-950 px-2 text-xs text-white disabled:pointer-events-auto hover:bg-opacity-80"
                        data-no-fast
                        data-fast-fallback
                        disabled={!running || phase !== "battle" || gameStatus.allyCooldown > 0 || energy < energyCost}
                        onClick={() => queueBattleAction(action)}
                      >
                        <span className="relative z-10">{PoGoAPI.formatMoveName(move.moveId)}</span>
                        {segmentCount > 0 ? (
                          <>
                            <span
                              className={`pointer-events-none absolute inset-0 z-0 ${getMoveTypeClass(move)} transition-opacity`}
                              style={{ opacity: completedCharges / segmentCount }}
                              aria-hidden="true"
                            />
                            <span
                              className={`pointer-events-none absolute inset-x-0 bottom-0 z-0 ${getMoveTypeClass(move)} transition-[height]`}
                              style={{ height: `${chargeProgress}%` }}
                              aria-hidden="true"
                            />
                            <span className="pointer-events-none absolute right-1 top-1 z-10 rounded bg-black/60 px-1 text-[9px] leading-4 text-white">
                              {completedCharges}/{segmentCount}
                            </span>
                          </>
                        ) : (
                          <span
                            className={`pointer-events-none absolute inset-x-0 bottom-0 z-0 ${getMoveTypeClass(move)} transition-[height]`}
                            style={{ height: `${chargeProgress}%` }}
                            aria-hidden="true"
                          />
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
                    disabled={!running || phase !== "battle"}
                    onClick={() => setPartyMenuOpen(true)}
                  >
                    Pokémon
                  </Button>
                </div>
                <p className="text-center text-[11px] text-stone-300">
                  Tap the battlefield to attack · Swipe sideways to dodge
                </p>
                <p className="pointer-events-none absolute bottom-1 left-0 right-0 text-center text-[8px] text-stone-300">
                  PokéChespin Realtime Max Player
                </p>
              </div>
            )}
            {phase === "switch" && gameStatus && (
              <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/70 p-4 pb-8">
                <div className="w-full rounded-2xl border border-amber-500 bg-gray-900/90 p-3 text-white shadow-xl">
                  <p className="mb-2 text-center text-sm font-bold">
                    Max meter full — switch Pokémon
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {attacker.map((pokemon, index) => (
                      <Button
                        key={pokemon.pokemonId}
                        variant="outline"
                        className="h-auto min-w-0 flex-col gap-1 bg-gray-700 p-2 text-xs text-white"
                        data-no-fast
                        disabled={!running || index === activeIndex || gameStatus.allyPokemonDamage[index] >= gameStatus.allyPokemonMaxHealth[index]}
                        onClick={() => switchPokemon(index)}
                      >
                        <SpriteWithFallback
                          src={showPokebattlerSprites ? spriteFor(pokemon.pokemonId) : PoGoAPI.getShowdownSprite(pokemon.pokemonId)}
                          fallbackSrc={spriteFor(pokemon.pokemonId)}
                          alt=""
                          draggable={false}
                          className="h-12 w-12 object-contain"
                        />
                        <span className="w-full truncate">{PoGoAPI.getPokemonNamePB(pokemon.pokemonId, allEnglishText)}</span>
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            )}
            {phase === "max-select" && gameStatus && (
              <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/70 p-4 pb-8">
                <div className="w-full rounded-2xl border border-rose-500 bg-gray-900/90 p-3 text-white shadow-xl">
                  <p className="mb-2 text-center text-sm font-bold">
                    Max Move {4 - gameStatus.maxPhaseCounter} of 3 — choose a move
                  </p>
                  <p className="mb-2 text-center text-xs text-stone-300">
                    Time left: {Math.ceil(phaseTime)}s
                  </p>
                  <div className={`grid ${hasMaxGuard || hasMaxSpirit ? "grid-cols-3" : "grid-cols-1"} justify-items-center gap-2`}>
                    <Button
                      className={`relative aspect-square h-auto w-full max-w-[88px] overflow-hidden whitespace-normal px-2 text-xs text-white ${maxAttack ? getMoveTypeClass(maxAttack) : "bg-zinc-950"}`}
                      data-no-fast
                      disabled={!running || !maxAttack}
                      onClick={() => useMaxMove("maxattack")}
                    >
                      {maxAttack ? PoGoAPI.formatMoveName(maxAttack.moveId) : "Max Attack"}
                    </Button>
                    {hasMaxGuard && <Button className="aspect-square h-auto w-full max-w-[88px] whitespace-normal px-2 text-xs" data-no-fast disabled={!running} onClick={() => useMaxMove("maxbarrier")}>Max Guard</Button>}
                    {hasMaxSpirit && <Button className="aspect-square h-auto w-full max-w-[88px] whitespace-normal px-2 text-xs" data-no-fast disabled={!running} onClick={() => useMaxMove("maxspirit")}>Max Spirit</Button>}
                  </div>
                </div>
              </div>
            )}
            {partyMenuOpen && phase === "battle" && gameStatus && (
              <div
                className="absolute inset-0 z-30 flex items-end justify-center bg-black/70 p-4 pb-2"
                onClick={(event) => {
                  if ((event.target as HTMLElement).closest("[data-party-switch]")) return;
                  queueDefaultFastAttack();
                }}
              >
                <div className="w-full rounded-2xl border border-gray-600 bg-gray-900/90 p-3 text-white shadow-xl">
                  <div className="mb-2 text-center"><strong>Battle Party</strong></div>
                  <div className="grid grid-cols-3 gap-2">
                    {attacker.map((pokemon, index) => (
                      <Button
                        key={pokemon.pokemonId}
                        variant="outline"
                        className={`relative h-auto min-w-0 flex-col gap-1 p-2 text-xs text-white ${index === activeIndex ? "border-gray-500 bg-gray-900" : "bg-gray-700"}`}
                        data-no-fast
                        data-party-switch
                        disabled={!running || gameStatus.allyCooldown > 0 || index === activeIndex || gameStatus.allyPokemonDamage[index] >= gameStatus.allyPokemonMaxHealth[index]}
                        onClick={(event) => {
                          event.stopPropagation();
                          queueBattleAction(`switch${index}`);
                          setPartyMenuOpen(false);
                        }}
                      >
                        <SpriteWithFallback
                          src={showPokebattlerSprites ? spriteFor(pokemon.pokemonId) : PoGoAPI.getShowdownSprite(pokemon.pokemonId)}
                          fallbackSrc={spriteFor(pokemon.pokemonId)}
                          alt=""
                          draggable={false}
                          className="h-12 w-12 object-contain"
                        />
                        <span className="w-full truncate">{PoGoAPI.getPokemonNamePB(pokemon.pokemonId, allEnglishText)}</span>
                        {showHPValues && <span className="text-center text-[10px]">{Math.max(0, gameStatus.allyPokemonMaxHealth[index] - gameStatus.allyPokemonDamage[index])} / {gameStatus.allyPokemonMaxHealth[index]} HP</span>}
                        <span className="h-1.5 w-full overflow-hidden rounded-full bg-stone-300">
                          <span
                            className={`block h-full ${getHealthColor(((gameStatus.allyPokemonMaxHealth[index] - gameStatus.allyPokemonDamage[index]) / gameStatus.allyPokemonMaxHealth[index]) * 100)}`}
                            style={{ width: `${Math.max(0, ((gameStatus.allyPokemonMaxHealth[index] - gameStatus.allyPokemonDamage[index]) / gameStatus.allyPokemonMaxHealth[index]) * 100)}%` }}
                          />
                        </span>
                      </Button>
                    ))}
                  </div>
                  <Button
                    className="mx-auto mt-3 flex min-w-28 bg-amber-50 text-stone-900 hover:bg-amber-100"
                    variant="outline"
                    data-no-fast
                    onClick={(event) => {
                      event.stopPropagation();
                      setPartyMenuOpen(false);
                    }}
                  >
                    Close
                  </Button>
                </div>
              </div>
            )}
            {phase === "idle" && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/50 p-4 backdrop-blur-[2px]">
                <Button className="h-14 min-w-[10rem] px-8 text-lg shadow-xl" data-no-fast onClick={startSimulation}>
                  Start Max Battle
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
            {!running && gameStatus && phase !== "ended" && phase !== "idle" && (
              <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                <p className="rounded-xl bg-black/70 px-4 py-2 text-lg font-semibold text-white">Paused</p>
              </div>
            )}
            {phase === "ended" && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/60 p-4">
                <p className="rounded-xl bg-black/70 px-4 py-2 text-lg font-semibold text-white">
                  {(gameStatus?.enemyPokemonDamage ?? 0) >= (gameStatus?.enemyPokemonMaxHealth || 0) ? "You win!" : "Max Battle ended"}
                </p>
                <Button data-no-fast onClick={startSimulation}>Play again</Button>
              </div>
            )}
          </ClickSparkWithProps>
        </div>
      )}

      <Card className={`mt-4 ${gameStyle ? "hidden" : ""}`}>
      <CardHeader>
        <CardTitle>Real-time Max Battle</CardTitle>
        <CardDescription>
          Battle time advances every 0.5 seconds. Max move selection pauses battle time; each Max move lasts 4 seconds.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {phase === "idle" || !gameStatus ? (
          <Button onClick={startSimulation} className="w-full">
            Start real-time simulation
          </Button>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-bold">Max Battle</p>
              </div>
              <div className="relative flex h-16 w-32 items-center justify-center">
                <SemiCircularProgress value={gameStatus.maxEnergy} color="text-rose-700" />
                <span className="absolute inset-0 flex translate-y-1/4 items-center justify-center text-xs font-bold">
                  {Math.floor(gameStatus.maxEnergy)}/100
                </span>
              </div>
              <Button variant="outline" onClick={startSimulation}>Restart</Button>
            </div>

            <Progress
              value={gameStatus.enemyPokemonMaxHealth
                ? (1 - gameStatus.enemyPokemonDamage / gameStatus.enemyPokemonMaxHealth) * 100
                : 0}
              color={getHealthColor(gameStatus.enemyPokemonMaxHealth
                ? (1 - gameStatus.enemyPokemonDamage / gameStatus.enemyPokemonMaxHealth) * 100
                : 0)}
              className="w-full"
            />
            <div className="flex justify-between text-xs">
              <span>Boss: {PoGoAPI.getPokemonNamePB(defender.pokemonId, allEnglishText)}</span>
              <span>{Math.max(0, gameStatus.enemyPokemonMaxHealth - gameStatus.enemyPokemonDamage)} HP</span>
            </div>
            <p className="text-xs">{gameStatus.enrageCurrentMessage?.message}</p>

            <div className="relative h-48 overflow-hidden rounded-lg border bg-gradient-to-b from-sky-100 to-emerald-100 dark:from-slate-800 dark:to-slate-950">
              <div className="absolute left-1/2 top-2 -translate-x-1/2 text-center">
                {enemySprite && (
                  <SpriteWithFallback src={enemySpriteSource} fallbackSrc={enemySprite} alt="" width={64} height={64} />
                )}
                <p className="text-xs font-semibold">{PoGoAPI.getPokemonNamePB(defender.pokemonId, allEnglishText)}</p>
              </div>
              {gameStatus.spawnedOrb.location !== "none" && gameStatus.spawnedOrb.timeLeft > 0 && (
                <div className={`absolute bottom-8 ${gameStatus.spawnedOrb.location === "left" ? "left-4" : "right-4"} animate-pulse rounded-full border-2 border-red-500 bg-red-200 px-3 py-2 text-xs font-bold text-red-900`}>
                  Max Orb
                </div>
              )}
              {gameStatus.targetDodgeWindow && gameStatus.enemyActiveMove?.isTarget && (
                <div className="absolute left-1/2 top-20 -translate-x-1/2 animate-bounce rounded bg-red-600 px-3 py-1 text-sm font-bold text-white">
                  DODGE!
                </div>
              )}
              <div
                className="absolute bottom-2 left-1/2 flex -translate-x-1/2 flex-col items-center transition-transform duration-300"
                style={{
                  transform: dodgeDirection === "left"
                    ? "translateX(calc(-50% - 72px))"
                    : dodgeDirection === "right" ? "translateX(calc(-50% + 72px))" : "translateX(-50%)",
                }}
              >
                {allySprite && (
                  <SpriteWithFallback src={allySpriteSource} fallbackSrc={allySprite} alt="" width={72} height={72} />
                )}
                <span className="rounded bg-white/80 px-2 text-xs font-semibold text-black">
                  {activePokemon ? PoGoAPI.getPokemonNamePB(activePokemon.pokemonId, allEnglishText) : "No active Pokémon"}
                </span>
              </div>
            </div>

            <div className="flex items-end justify-between gap-3">
              <span className="text-xs font-semibold">
                {activePokemon ? PoGoAPI.getPokemonNamePB(activePokemon.pokemonId, allEnglishText) : "No active Pokémon"}
              </span>
              <span className="text-xs">{allyBattleMessage}</span>
            </div>
            <div>
              <Progress
                value={gameStatus.allyPokemonMaxHealth[activeIndex]
                  ? (1 - gameStatus.allyPokemonDamage[activeIndex] / gameStatus.allyPokemonMaxHealth[activeIndex]) * 100
                  : 0}
                color={getHealthColor(gameStatus.allyPokemonMaxHealth[activeIndex]
                  ? (1 - gameStatus.allyPokemonDamage[activeIndex] / gameStatus.allyPokemonMaxHealth[activeIndex]) * 100
                  : 0)}
                className="w-full"
              />
            </div>
            {shieldCount > 0 && (
              <div className="flex justify-end gap-1" aria-label={`${shieldCount} Max Guard shields`}>
                {Array.from({ length: shieldCount }, (_, index) => (
                  <span key={index} title="Max Guard" className="text-sm text-blue-600">◆</span>
                ))}
              </div>
            )}
            <div className="flex justify-between text-xs">
              <span>HP: {Math.max(0, gameStatus.allyPokemonMaxHealth[activeIndex] - gameStatus.allyPokemonDamage[activeIndex])}/{gameStatus.allyPokemonMaxHealth[activeIndex]}</span>
              <span>Energy: {gameStatus.allyEnergy[activeIndex]}/100</span>
            </div>
            <Progress value={gameStatus.allyEnergy[activeIndex]} className="w-full" />
            <p className="text-xs">{getBattleMessage(gameStatus.enemyCurrentMessage?.message)}</p>

            {phase === "switch" && (
              <div className="space-y-2 rounded-lg border border-amber-500 p-3">
                <p className="text-sm font-semibold">Max meter full — switch Pokémon</p>
                {attacker.map((pokemon, index) => (
                  <Button
                    key={pokemon.pokemonId}
                    disabled={index === activeIndex || gameStatus.allyPokemonDamage[index] >= gameStatus.allyPokemonMaxHealth[index]}
                    onClick={() => switchPokemon(index)}
                    className="w-full"
                  >
                    Switch to {PoGoAPI.getPokemonNamePB(pokemon.pokemonId, allEnglishText)}
                  </Button>
                ))}
              </div>
            )}

            {phase === "max-select" && (
              <div className="space-y-2 rounded-lg border border-rose-500 p-3">
                <p className="text-sm font-semibold">
                  Max move {4 - gameStatus.maxPhaseCounter} of 3 — choose a move
                </p>
                <p className="text-xs text-muted-foreground">
                  Time left: {Math.ceil(phaseTime)}s
                </p>
                <Button disabled={!maxAttack} onClick={() => useMaxMove("maxattack")} className="w-full">
                  {maxAttack ? PoGoAPI.formatMoveName(maxAttack.moveId) : "Max Attack"}
                </Button>
                {hasMaxGuard && <Button onClick={() => useMaxMove("maxbarrier")} className="w-full">Max Guard</Button>}
                {hasMaxSpirit && <Button onClick={() => useMaxMove("maxspirit")} className="w-full">Max Spirit</Button>}
              </div>
            )}

            {phase === "max-animation" && (
              <p className="rounded bg-rose-100 p-2 text-center text-sm font-semibold text-rose-900">Max move</p>
            )}
            {phase === "recovery" && (
              <p className="rounded bg-slate-100 p-2 text-center text-sm">Max phase complete</p>
            )}

            {phase === "battle" && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <Button disabled={gameStatus.allyCooldown > 0} onClick={() => queueBattleAction("fast")}>
                    {activeQuickMove ? PoGoAPI.formatMoveName(activeQuickMove.moveId) : "Fast Move"}
                  </Button>
                  <Button
                    disabled={gameStatus.allyCooldown > 0 || gameStatus.allyEnergy[activeIndex] < -(chargedMove[activeIndex]?.energyDelta || 0)}
                    onClick={() => queueBattleAction("charged")}
                  >
                    {chargedMove[activeIndex] ? PoGoAPI.formatMoveName(chargedMove[activeIndex].moveId) : "Charged Move"}
                  </Button>
                  {secondChargedMove[activeIndex] && (
                    <Button
                      disabled={gameStatus.allyCooldown > 0 || gameStatus.allyEnergy[activeIndex] < -(secondChargedMove[activeIndex].energyDelta || 0)}
                      onClick={() => queueBattleAction("charged2")}
                      className="col-span-2"
                    >
                      {PoGoAPI.formatMoveName(secondChargedMove[activeIndex].moveId)}
                    </Button>
                  )}
                  <Button disabled={!running} onClick={() => queueBattleAction("dodgeleft")}>← Dodge</Button>
                  <Button disabled={!running} onClick={() => queueBattleAction("dodgeright")}>Dodge →</Button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {attacker.map((pokemon, index) => (
                    <Button
                      key={pokemon.pokemonId}
                      disabled={index === activeIndex || gameStatus.allyPokemonDamage[index] >= gameStatus.allyPokemonMaxHealth[index]}
                      onClick={() => {
                        const nextStatus = runTurn(`switch${index}`);
                        if (nextStatus?.allyCooldown === 0 && nextStatus.activeAllyIndex !== activeIndex) {
                          setStatus(nextStatus);
                        }
                      }}
                    >
                      {PoGoAPI.getPokemonNamePB(pokemon.pokemonId, allEnglishText)}
                    </Button>
                  ))}
                </div>
              </>
            )}
          </>
        )}
        {phase === "ended" && (
          <div className="space-y-2 text-center">
            <p className="font-semibold">{(gameStatus?.enemyPokemonDamage ?? 0) >= (gameStatus?.enemyPokemonMaxHealth || 0) ? "Max Battle won!" : "Max Battle ended."}</p>
            <Button onClick={startSimulation} className="w-full">Play again</Button>
          </div>
        )}
      </CardContent>
      </Card>
    </>
  );
}
