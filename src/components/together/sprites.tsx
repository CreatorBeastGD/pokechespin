"use client";

/** Pictures and colours of a battle, as in the realtime raid player. */
import { useLayoutEffect, useRef, useState, type CSSProperties, type ImgHTMLAttributes } from "react";
import Topography from "@/components/Topography";
import { PoGoAPI } from "../../../lib/PoGoAPI";
import type { GameData } from "./data";

export type Sprite = { front: string; back: string; fallback: string };

/** Some pictures are chosen by chance, so a battle asks for each of them once. */
export function spriteFor(data: GameData, pokemonId: string): Sprite {
  const image = PoGoAPI.getPokemonImageByID(pokemonId, data.images);
  const drawn = localStorage.getItem("showPokebattlerSprites") === "false" || !image;
  return {
    front: drawn ? PoGoAPI.getShowdownSprite(pokemonId) : image,
    back: drawn ? PoGoAPI.getShowdownSprite(pokemonId, true) : image,
    fallback: image || PoGoAPI.getShowdownSprite(pokemonId),
  };
}

type PictureProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & { src: string; fallback: string };

export function Picture({ src, fallback, alt, ...rest }: PictureProps) {
  const [failed, setFailed] = useState<string | null>(null);
  const shown = failed === src ? fallback : src;
  return <img {...rest} alt={alt ?? ""} draggable={false} src={shown} onError={() => shown !== fallback && setFailed(src)} />;
}

type Shown = { swapKey: string; src: string; fallback: string; alt: string; filter?: string };

/** A Pokémon that jumps out when another one comes in. */
export function SwapPicture({ className, spriteClassName, animationDuration, size = 1, ...current }: Shown & { className: string; spriteClassName: string; animationDuration?: string; size?: number }) {
  const last = useRef<Shown>(current);
  const [previous, setPrevious] = useState<Shown | null>(null);
  useLayoutEffect(() => {
    if (last.current.swapKey !== current.swapKey) setPrevious(last.current);
    last.current = current;
  });
  const style = (shown: Shown): CSSProperties | undefined => (shown.filter ? { filter: shown.filter } : undefined);
  return (
    <div className={className} style={{ animationDuration, scale: size, transformOrigin: "20% 100%" }}>
      {previous && (
        <Picture key={`out ${previous.swapKey}`} src={previous.src} fallback={previous.fallback} aria-hidden="true" className={`${spriteClassName} pokemon-swap-out`} style={style(previous)} />
      )}
      <Picture
        key={`in ${current.swapKey}`}
        src={current.src}
        fallback={current.fallback}
        alt={current.alt}
        className={`${spriteClassName}${previous ? " pokemon-swap-in" : ""}`}
        style={style(current)}
        onAnimationEnd={(event) => event.animationName === "pokemon-swap-jump" && setPrevious(null)}
      />
    </div>
  );
}

export const shadowFilter = (pokemonId: string) =>
  PoGoAPI.isShadow(pokemonId) ? "drop-shadow(0 0 6px rgb(88, 3, 105)) drop-shadow(0 0 12px rgba(109, 6, 193, 0.85))" : undefined;

const TYPE_COLORS: Record<string, string> = {
  normal: "#919aa1", fighting: "#d5425f", flying: "#9bb3e1", poison: "#b962cf", ground: "#d68e5e", rock: "#cbbd8d",
  bug: "#99c32f", ghost: "#626dbd", steel: "#5497a3", fire: "#ffa152", water: "#5faadd", grass: "#5dbe67",
  electric: "#f7da5b", psychic: "#fb8684", ice: "#7dd2c7", dragon: "#0970bb", dark: "#656777", fairy: "#ffaef0",
};
const typeName = (type?: string) => String(type ?? "normal").replace("POKEMON_TYPE_", "").toLowerCase();
export const typeColor = (type?: string): string | undefined => (type ? TYPE_COLORS[typeName(type)] : undefined);
export const typeClass = (move: any) => `type-${typeName(move?.type)}`;

export const healthColor = (percent: number) => (percent >= 50 ? "bg-green-500" : percent >= 25 ? "bg-yellow-500" : "bg-red-500");

/** One beat of a Pokémon's movement while it attacks. */
export function beat(move: any): string {
  const ms = Number(move?.durationMs);
  return `${(ms > 0 ? Math.ceil(ms / 500) * 500 : 1000) / 2}ms`;
}

/** The moving background of the battle. */
export function Background({ color, second, still }: { color: string; second?: string; still: boolean }) {
  return (
    <div className="raid-game-topography pointer-events-none absolute inset-0 z-0" aria-hidden="true" style={{ backgroundColor: still ? `${color}20` : undefined }}>
      {!still && (
        <Topography
          color={color} flash={false} lineCount={30} lineWidth={0.9} elevation={0.5} foreground={0.2} tilt={45} speed={0.23}
          direction="forward" glow={0.9} depthOfField={0} fog={0.75} hoverEffect="light" clickEffect="none" majorLines scale={1.5}
          detail={1} morph={1} brightness={2} markers="dots" glitch={0} opacity={0.6} mouseInteraction mouseRadius={2.2}
          mouseStrength={0} trail={0.3} parallax={0.42} intro={false} lightMode={false} dpr={1}
          style={{ width: "100%", height: "100%", backgroundColor: second ? `${second}10` : undefined }}
        />
      )}
    </div>
  );
}
