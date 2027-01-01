"use client";

/** What the realtime players have in common: the solo raid player and the one that shows a battle of the server. */
import { useLayoutEffect, useRef, useState, type ImgHTMLAttributes } from "react";
import Topography from "@/components/Topography";
import { PoGoAPI } from "../../lib/PoGoAPI";

type SpriteWithFallbackProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  src: string;
  fallbackSrc: string;
};

export function SpriteWithFallback({ src, fallbackSrc, ...imageProps }: SpriteWithFallbackProps) {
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

export function PokemonSwapSprite({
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

export const pokemonTypeColors: Record<string, string> = {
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

export const getShadowSpriteFilter = (pokemonId: string) =>
  PoGoAPI.isShadow(pokemonId.toUpperCase())
    ? "drop-shadow(0 0 6px rgb(88, 3, 105)) drop-shadow(0 0 12px rgba(109, 6, 193, 0.85))"
    : undefined;

export const getHealthColor = (percent: number) => {
  if (percent >= 50) return "bg-green-500";
  if (percent >= 25) return "bg-yellow-500";
  return "bg-red-500";
};

export const getMoveTypeClass = (move: any) =>
  `type-${String(move?.type ?? "normal").replace("POKEMON_TYPE_", "").toLowerCase()}`;

export const getMoveName = (move: any) =>
  move?.moveId ? PoGoAPI.formatMoveName(move.moveId) : "Move";

export const getMoveAnimationDuration = (move: any) => {
  const durationMs = Number(move?.durationMs);
  const normalizedDurationMs = Number.isFinite(durationMs) && durationMs > 0
    ? Math.ceil(durationMs / 500) * 500
    : 1000;

  return `${normalizedDurationMs / 2}ms`;
};

/** The moving background of the game card. */
export function RaidTopography({ color, secondColor, disabled, flash, dpr }: {
  color?: string;
  secondColor?: string;
  disabled: boolean;
  flash: boolean;
  dpr?: number;
}) {
  return (
    <div className={"raid-game-topography pointer-events-none absolute inset-0 z-0"} aria-hidden="true" style={{
      backgroundColor: disabled ? color+"20" : undefined
     }}>
      {!disabled && (
        <Topography
        color={color}
        flash={flash}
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
        dpr={dpr}
        style={{
          width: "100%",
          height: "100%",
          backgroundColor: secondColor
            ? `${secondColor}10`
            : undefined,
        }}
      />
      )}
    </div>
  );
}

/** The inside of a charged attack's button: its name and how much energy there is for it. */
export function ChargedMoveGauge({ move, energy, keybind }: { move: any; energy: number; keybind: string | null }) {
  const energyCost = -move.energyDelta;
  const segmentCount = energyCost === 33 ? 3 : energyCost === 50 ? 2 : 0;
  const completedCharges = segmentCount > 0
    ? Math.min(segmentCount, Math.floor(energy / energyCost))
    : 0;
  const chargeProgress = segmentCount > 0
    ? completedCharges === segmentCount
      ? 100
      : ((energy - completedCharges * energyCost) / energyCost) * 100
    : 0;

  return (
    <>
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
          {keybind !== null && (
            <span className="pointer-events-none absolute left-1 top-1 z-10 rounded bg-black/60 px-1 text-[9px] leading-4 text-white">
              {keybind}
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
        {keybind !== null && (
            <span className="pointer-events-none absolute left-1 top-1 z-10 rounded bg-black/60 px-1 text-[9px] leading-4 text-white">
              {keybind}
            </span>
          )}</>
      )}
    </>
  );
}
