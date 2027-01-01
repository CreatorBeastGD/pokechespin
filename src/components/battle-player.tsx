"use client";

/**
 * A battle of the Pokebattler server in the look of the realtime raid player. It only shows what is in
 * the server's battle log (lib/pokebattler/replay.ts): nothing is calculated or simulated here.
 */
import { memo, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Pause, Play, RotateCcw, Shield, SkipForward, X } from "lucide-react";
import { buildReplay, type Attack, type Moment, type Replay, type ReplayEvent, type TrainerMoment } from "../../lib/pokebattler/replay";
import { PoGoAPI } from "../../lib/PoGoAPI";
import {
  ChargedMoveGauge, PokemonSwapSprite, RaidTopography, SpriteWithFallback,
  getHealthColor, getMoveAnimationDuration, getMoveName, getMoveTypeClass, getShadowSpriteFilter, pokemonTypeColors,
} from "./raid-player-parts";
import type { WatchBattleProps } from "./watch-battle";

const SPEEDS = [1, 2, 4];
const JUMP_MS = 10_000;
/** The page is drawn about 15 times a second. The bars and sprites move smoothly in between. */
const DRAW_MS = 60;
/** How long numbers and messages stay, in real time. */
const POPUP_MS = 500;
const MESSAGE_MS = 3000;
const WARNING_SECONDS = [30, 25, 20, 15, 10, 5, 4, 3, 2, 1, 0];

/** White text that can be read on every type colour. */
const ON_TYPE = "text-white [text-shadow:0_0_3px_#000,0_1px_2px_#000]";

type Assets = { images: any; moves: any[] };
type Sprite = { src: string; back: string; fallback: string };

/** The clock of the film: it only runs while the page is visible. */
function useClock(duration: number) {
  const [time, setTime] = useState(0);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const clock = useRef(0);

  useEffect(() => {
    if (!running) return;
    let [last, drawn] = [performance.now(), 0];
    let frame = 0;
    const tick = (now: number) => {
      clock.current = Math.min(duration, clock.current + Math.min(250, Math.max(0, now - last)) * speed);
      last = now;
      const over = clock.current >= duration;
      if (over || now - drawn >= DRAW_MS) {
        drawn = now;
        setTime(clock.current);
      }
      if (over) setRunning(false);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, speed, duration]);

  const jump = useCallback((to: number) => {
    clock.current = Math.min(duration, Math.max(0, to));
    setTime(clock.current);
  }, [duration]);
  const toggle = useCallback(() => {
    if (clock.current >= duration) jump(0);
    setRunning((now) => !now);
  }, [duration, jump]);
  const restart = useCallback(() => {
    jump(0);
    setRunning(true);
  }, [jump]);
  return { time, running, speed, setSpeed, jump, toggle, restart };
}

function useWide(): boolean {
  const [wide, setWide] = useState(() => window.matchMedia("(min-width: 900px)").matches);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 900px)");
    const update = () => setWide(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return wide;
}

const minutes = (ms: number) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;
const share = (part: number, whole: number) => Math.max(0, Math.min(100, (part / whole) * 100));

/** The names that players know. The number at the end is the level. */
function moveName(id: string): string {
  if (id.startsWith("MAX_SHIELD")) return "Max Guard";
  if (id.startsWith("MAX_HEAL")) return "Max Spirit";
  const name = getMoveName({ moveId: id.replace(/^(G?MAX_.*?)\d$/, "$1").replace(/^(BEHEMOTH_(?:BLADE|BASH))\d$/, "$1") });
  return name.replace(/^Gmax /, "G-Max ");
}

function Bar({ value, color, className = "h-1.5" }: { value: number; color: string; className?: string }) {
  return (
    <span className={`block w-full overflow-hidden rounded-full bg-stone-300 ${className}`}>
      <span className={`block h-full transition-[width,background-color] duration-100 ${color}`} style={{ width: `${value}%` }} />
    </span>
  );
}

const statusText = (status: TrainerMoment["status"], backIn: number | null) =>
  ({
    fighting: "",
    fainted: "Fainted",
    relobby: backIn === null ? "Relobbying" : `Relobbying ${backIn}s`,
    cheering: "Cheering",
    out: "No Pokémon left",
  })[status];

type CardProps = {
  index: number;
  name: string;
  followed: boolean;
  sprite: Sprite;
  shadow: string | undefined;
  pokemon: string;
  health: number | null;
  damage: number;
  shield: number;
  note: string;
  noteClass: string;
  dimmed: boolean;
  /** Pokémon of the team that have not fainted. */
  left: number;
  size: number;
  onFollow: (trainer: number) => void;
};

/** One trainer, small. A tap brings them to the front. */
const TrainerCard = memo(function TrainerCard(props: CardProps) {
  const { index, name, followed, sprite, shadow, pokemon, health, damage, shield, note, noteClass, dimmed, left, size, onFollow } = props;
  return (
    <button
      type="button"
      aria-pressed={followed}
      aria-label={`Follow ${name}, ${pokemon}`}
      onClick={() => onFollow(index)}
      className={`relative flex min-w-0 flex-col items-center gap-0.5 rounded-xl border bg-black/50 px-1.5 pb-1.5 pt-1 text-center text-white ${followed ? "border-amber-300" : "border-stone-600"}`}
    >
      <span className="flex w-full items-center justify-between gap-1 text-[10px] font-semibold leading-4">
        <span className="truncate">{name}</span>
        <span className="shrink-0 text-stone-300">{left}/{size}</span>
      </span>
      <SpriteWithFallback
        src={sprite.src}
        fallbackSrc={sprite.fallback}
        alt=""
        draggable={false}
        className={`h-10 w-10 object-contain transition-opacity ${dimmed ? "opacity-30 grayscale" : ""}`}
        style={{ filter: dimmed ? undefined : shadow }}
      />
      {shield > 0 && (
        <span className="absolute right-1 top-6 flex items-center rounded bg-sky-700 px-1 text-[9px] leading-4">
          <Shield className="mr-0.5 h-2.5 w-2.5" aria-hidden="true" />{shield}
        </span>
      )}
      <Bar value={health ?? 0} color={getHealthColor(health ?? 0)} />
      <span className={`h-4 w-full truncate rounded px-0.5 text-[9px] font-semibold leading-4 ${note ? noteClass : ""}`}>{note || pokemon}</span>
      <span className="text-[10px] leading-3 tabular-nums text-stone-300">{damage} dmg</span>
    </button>
  );
});

function Popup({ id, className, children }: { id: number; className: string; children: ReactNode }) {
  return (
    <p key={id} className={`damagePanel absolute z-10 rounded-lg bg-red-400/80 px-2 py-1 text-center text-base font-semibold leading-tight text-white shadow ${className}`}>
      {children}
    </p>
  );
}

function Film({ replay, assets, boss, bossTitle, allEnglishText }: Omit<WatchBattleProps, "battle"> & { replay: Replay; assets: Assets }) {
  const { time, running, speed, setSpeed, jump, toggle, restart } = useClock(replay.duration);
  const [followed, setFollowed] = useState(0);
  const wide = useWide();
  const [settings] = useState(() => ({
    still: localStorage.getItem("raidGameTopographyDisabled") === "true" || window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    showdown: localStorage.getItem("showPokebattlerSprites") === "false",
  }));

  const nameOf = (pokemonId: string): string => PoGoAPI.getPokemonNamePB(pokemonId, allEnglishText);
  const trainerName = (i: number) => `${replay.kind === "max" ? "Member" : "Trainer"} ${i + 1}`;
  const moveOf = (id: string) => PoGoAPI.getMovePBByID(id, assets.moves) ?? { moveId: id };
  const sprites = useMemo(() => {
    const ids = new Set([replay.boss.pokemonId, ...replay.trainers.flat().map((p) => p.pokemonId)]);
    return new Map([...ids].map((id): [string, Sprite] => {
      const image = PoGoAPI.getPokemonImageByID(id, assets.images);
      const [front, back] = [PoGoAPI.getShowdownSprite(id), PoGoAPI.getShowdownSprite(id, true)];
      const drawn = settings.showdown || !image;
      return [id, { src: drawn ? front : image, back: drawn ? back : image, fallback: image || front }];
    }));
  }, [replay, assets, settings]);
  const spriteOf = (id: string) => sprites.get(id) as Sprite;

  const now: Moment = replay.at(time);
  const me = now.trainers[followed];
  const team = replay.trainers[followed];
  const pokemon = team[me.slot];
  const over = time >= replay.duration;
  const popup = POPUP_MS * speed;
  const recent = (at: number, length = popup) => time >= at && time - at < length;

  const attack = me.attack;
  const bossMove = now.boss.attack;
  const bossHit = now.boss.landed;
  const myHit = bossHit && recent(bossHit.at) ? bossHit.hits.find((h) => h.trainer === followed) : undefined;
  const healed = now.trainers.reduce((sum, t) => {
    const heal = t.landed?.heals && recent(t.landed.at) ? t.landed.heals.find((h) => h.trainer === followed) : undefined;
    return sum + (heal?.hp ?? 0);
  }, 0);
  const healedAt = Math.max(...now.trainers.map((t) => (t.landed?.heals ? t.landed.at : 0)));

  const bossHealth = share(now.boss.hp, replay.boss.hp);
  const secondsLeft = Math.ceil(now.remaining / 1000);
  const health = (t: TrainerMoment, i: number) => {
    const [hp, full] = [t.hp[t.slot], replay.trainers[i][t.slot].hp];
    return hp === null || full === null ? null : share(hp, full);
  };
  const myHealth = health(me, followed);
  const backIn = (t: TrainerMoment) => (t.backAt === null ? null : Math.max(1, Math.ceil((t.backAt - time) / 1000)));
  const nextPhase = replay.phases.find((p) => p.start > time + 500);

  /** What several trainers do at the same moment is one line. */
  const eventText = (e: ReplayEvent, trainers: number[]): string => {
    const all = replay.trainers.length > 1 && trainers.length === replay.trainers.length;
    const who = all ? "Everyone" : [trainerName(trainers[0] ?? 0), ...trainers.slice(1).map((i) => i + 1)].join(", ");
    const which = e.slot === undefined ? "" : nameOf(replay.trainers[e.trainer ?? 0][e.slot].pokemonId);
    switch (e.kind) {
      case "faint": return replay.trainers.length > 1 ? `${who}: ${which} fainted` : `${which} fainted`;
      case "relobby": return `${who}: relobby`;
      case "back": return `${who}: back with the whole team`;
      case "orb": return `${who}: Max orb`;
      case "cheer": return `${who}: cheering from now on`;
      case "party-power": return `${who}: Party Power is ready`;
      case "enraged": return "The boss is enraged!";
      case "stronger": return "The boss attacks harder now!";
      case "subdued": return "The boss is subdued";
      default: return "";
    }
  };
  const latest = replay.events.slice(Math.max(0, now.events - 60), now.events).filter((e) => recent(e.at, MESSAGE_MS * speed));
  const together = (a: ReplayEvent, b: ReplayEvent) =>
    a.kind === b.kind && a.at === b.at && (a.slot === undefined || replay.trainers[a.trainer ?? 0][a.slot].pokemonId === replay.trainers[b.trainer ?? 0][b.slot ?? 0].pokemonId);
  const messages = latest.filter((e, i) => latest.findIndex((other) => together(e, other)) === i)
    .map((e) => ({ at: e.at, text: eventText(e, latest.filter((other) => together(e, other)).flatMap((other) => other.trainer ?? [])) }))
    .filter((m) => m.text).slice(-3);

  const myMessage = attack && attack.kind !== "fast"
    ? { guard: `Max Guard: ${attack.shield} HP shield`, spirit: "Max Spirit heals everyone", max: `Using ${moveName(attack.move)}`, charged: `Using ${moveName(attack.move)}`, fast: "" }[attack.kind] + (attack.powered ? " with Party Power" : "")
    : statusText(me.status, backIn(me));
  const bossTarget = bossMove?.target === "all" ? " on everyone" : bossMove?.target === "one" && bossMove.hits[0] ? ` on ${trainerName(bossMove.hits[0].trainer)}` : "";

  const animation = (move: string) => ({ animationDuration: `${parseFloat(getMoveAnimationDuration(moveOf(move))) / speed}ms` });
  const mySprite = spriteOf(pokemon.pokemonId);
  const standing = me.status === "fighting";
  const allyMovement = !standing ? "opacity-30 grayscale" : me.dodging ? "pokemon-ally-dodging" : attack && attack.kind !== "guard" && attack.kind !== "spirit" ? "raid-ally-attacking" : "";
  const colors = [boss.type, boss.type2].map((type) => (type ? pokemonTypeColors[PoGoAPI.formatTypeName(type).toLowerCase()] : undefined));
  const color = colors[0] ?? "#4fff60";

  const noteOf = (t: TrainerMoment): [string, string] => {
    const big: Attack | null = t.attack && t.attack.kind !== "fast" ? t.attack : null;
    if (big) return [moveName(big.move), getMoveTypeClass(moveOf(big.move)) + " " + ON_TYPE];
    return [statusText(t.status, backIn(t)), "bg-stone-700"];
  };
  const many = replay.trainers.length > 4;
  const cards = replay.trainers.length > 1 && (
    <div
      role="group"
      aria-label="Trainers. Choose one to follow."
      className={wide
        ? "grid max-h-full w-[270px] shrink-0 grid-cols-2 content-start gap-2 overflow-y-auto"
        : many ? "flex gap-1.5 overflow-x-auto px-3 pb-2 [&>*]:w-[78px] [&>*]:shrink-0" : "grid gap-1.5 px-3 pb-2"}
      style={!wide && !many ? { gridTemplateColumns: `repeat(${replay.trainers.length}, minmax(0, 1fr))` } : undefined}
    >
      {now.trainers.map((t, i) => {
        const { pokemonId } = replay.trainers[i][t.slot];
        const [note, noteClass] = noteOf(t);
        return (
          <TrainerCard
            key={i}
            index={i}
            name={trainerName(i)}
            followed={i === followed}
            sprite={spriteOf(pokemonId)}
            shadow={getShadowSpriteFilter(pokemonId)}
            pokemon={nameOf(pokemonId)}
            health={health(t, i)}
            damage={t.damage}
            shield={t.shield}
            note={note}
            noteClass={noteClass}
            dimmed={t.status !== "fighting"}
            left={t.fainted.filter((f) => !f).length}
            size={t.fainted.length}
            onFollow={setFollowed}
          />
        );
      })}
    </div>
  );

  const onKeyDown = (event: KeyboardEvent) => {
    if ((event.target as HTMLElement).closest("button, input")) return;
    if (event.key === " ") toggle();
    else if (event.key === "ArrowLeft") jump(time - JUMP_MS);
    else if (event.key === "ArrowRight") jump(time + JUMP_MS);
    else return;
    event.preventDefault();
  };

  const control = "flex h-10 min-w-10 items-center justify-center rounded-lg border border-stone-400 bg-amber-50 px-2 text-xs font-semibold text-stone-900 disabled:opacity-40";
  const ending = { won: "You win!", time: "Time is over.", fainted: "All Pokémon have fainted." }[replay.ending];

  return (
    <div className={`battle-replay flex min-h-0 flex-1 justify-center gap-3 ${running ? "" : "battle-replay--paused"}`} onKeyDown={onKeyDown}>
      <div className="flex min-h-0 w-full max-w-[430px] flex-col gap-2">
        <div
          className="raid-game-background relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border border-stone-600 text-white shadow-xl"
          style={{ backgroundColor: color }}
        >
          <RaidTopography color={color} secondColor={colors[1]} disabled={settings.still} flash={!now.phase && WARNING_SECONDS.includes(secondsLeft)} dpr={1} />
          {now.phase && <div className="pointer-events-none absolute inset-0 z-0 bg-fuchsia-900/50" aria-hidden="true" />}

          <div className="raid-game-panel shrink-0 px-4 pb-2 pt-3">
            <div className="mb-1.5 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{nameOf(replay.boss.pokemonId)}</p>
                <p className="flex items-center justify-between gap-2 text-xs text-stone-300">
                  <span className="truncate">{bossTitle}</span>
                  {now.boss.state !== "normal" && <span className="shrink-0 rounded bg-red-600 px-1 font-semibold text-white">{now.boss.state === "enraged" ? "Enraged" : "Stronger"}</span>}
                  <span className="shrink-0 font-semibold tabular-nums text-white">{now.boss.hp} / {replay.boss.hp} HP</span>
                </p>
              </div>
              <strong className="shrink-0 rounded-full bg-stone-200 px-3 py-1 text-sm tabular-nums text-black" aria-label={`${secondsLeft} seconds left`}>{secondsLeft}s</strong>
            </div>
            <Bar value={bossHealth} color={getHealthColor(bossHealth)} className="h-3" />
            {replay.kind === "max" && (
              <div className="mt-2 flex items-center gap-2 text-[11px] font-semibold">
                <span className="w-24 shrink-0">{now.phase ? `Max phase ${now.phase.number}` : `Max Meter ${Math.floor(now.meter)}%`}</span>
                <Bar value={now.meter} color="bg-fuchsia-500" className="h-2" />
              </div>
            )}
          </div>
          {!wide && <div className="raid-game-panel shrink-0">{cards}</div>}

          <div className="raid-game-stage min-h-[220px] flex-1 overflow-hidden">
            <div className="absolute left-3 top-1 z-10 w-[46%] space-y-1 text-[11px] font-semibold leading-tight text-white drop-shadow-md">
              {messages.map((m) => <p key={`${m.at} ${m.text}`}>{m.text}</p>)}
            </div>
            {bossMove && !over && (
              <span className="absolute right-[8%] top-1 z-10 block h-2 w-36 overflow-hidden rounded-full bg-primary/20" aria-hidden="true">
                <span className={`block h-full origin-left transition-transform duration-75 ease-linear ${getMoveTypeClass(moveOf(bossMove.move))}`} style={{ transform: `scaleX(${share(bossMove.at - time, bossMove.at - bossMove.start) / 100})` }} />
              </span>
            )}
            <SpriteWithFallback
              src={spriteOf(replay.boss.pokemonId).src}
              fallbackSrc={spriteOf(replay.boss.pokemonId).fallback}
              alt={nameOf(replay.boss.pokemonId)}
              draggable={false}
              className={`pointer-events-none absolute right-[8%] top-[5%] h-[42%] max-h-44 w-36 object-contain drop-shadow-lg transition-opacity sm:w-44 ${over && replay.ending === "won" ? "opacity-0" : ""} ${bossMove && time < bossMove.at && !over ? "raid-enemy-attacking" : ""}`}
              style={{ filter: getShadowSpriteFilter(replay.boss.pokemonId), ...(bossMove ? animation(bossMove.move) : {}) }}
            />
            {me.landed && me.landed.damage > 0 && recent(me.landed.at) && (
              <Popup key={`boss ${me.landed.at}`} id={me.landed.at} className="right-[12%] top-[24%]">{me.landed.damage} HP</Popup>
            )}
            {bossMove?.charged && !over && (
              <p className="absolute right-4 top-[46%] z-10 max-w-[80%] rounded-lg bg-black/80 px-2 py-1 text-right text-sm font-semibold leading-tight text-white shadow">
                {moveName(bossMove.move)}{bossTarget}
              </p>
            )}

            <PokemonSwapSprite
              swapKey={followed * 100 + me.slot}
              src={mySprite.back}
              fallbackSrc={mySprite.fallback}
              alt={nameOf(pokemon.pokemonId)}
              className={`pointer-events-none absolute bottom-[9%] left-[7%] h-[42%] max-h-48 w-40 sm:w-48 ${allyMovement}`}
              spriteClassName={`absolute inset-0 h-full w-full object-contain drop-shadow-xl ${now.phase && standing ? "scale-125" : ""}`}
              style={{ filter: getShadowSpriteFilter(pokemon.pokemonId), ...(attack ? animation(attack.move) : {}) }}
            />
            {myHit && (
              <Popup key={`me ${bossHit?.at}`} id={bossHit?.at ?? 0} className="bottom-[34%] left-[45%]">
                {myHit.absorbed === null || (myHit.absorbed > 0 && !myHit.damage) ? "Shield holds" : `${myHit.damage} HP`}{myHit.dodged && ", dodged"}
              </Popup>
            )}
            {healed > 0 && (
              <p className="absolute bottom-[34%] left-[45%] z-10 rounded-lg bg-green-600 px-2 py-1 text-base font-semibold leading-tight text-white shadow" key={healedAt}>+{healed} HP</p>
            )}
            <div className="absolute bottom-[53%] left-[5%] z-10 w-44 text-[11px] font-semibold text-white drop-shadow-md">
              <div className="mb-1 flex justify-between gap-2">
                <span className="truncate">{nameOf(pokemon.pokemonId)}</span>
                {me.hp[me.slot] !== null && <span className="shrink-0 tabular-nums">{me.hp[me.slot]} HP</span>}
              </div>
              {myHealth !== null && <Bar value={myHealth} color={getHealthColor(myHealth)} className="h-3" />}
              <div className="mt-1 flex items-center gap-1">
                <Bar value={me.energy} color="bg-blue-500" className="h-1.5" />
                {me.shield > 0 && (
                  <span className="flex shrink-0 items-center rounded bg-sky-700 px-1 text-[10px] leading-4"><Shield className="mr-0.5 h-3 w-3" aria-hidden="true" />{me.shield} HP</span>
                )}
                {me.partyPower && <span className="shrink-0 rounded bg-purple-600 px-1 text-[10px] leading-4">Party Power</span>}
              </div>
            </div>
            {myMessage && !over && (
              <p className="absolute bottom-[3%] left-4 z-10 max-w-[80%] rounded-lg bg-black/80 px-2 py-1 text-left text-sm font-semibold leading-tight text-white shadow">{myMessage}</p>
            )}
            {(over || !running) && (
              <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                <p className="rounded-xl bg-black/80 px-4 py-2 text-lg font-semibold text-stone-200" role="status">{over ? ending : "Paused"}</p>
              </div>
            )}
          </div>

          <div className="raid-game-panel flex shrink-0 items-stretch gap-3 px-3 pb-2 pt-1">
            {pokemon.chargedMoves.map((id) => {
              const move = moveOf(id);
              return (
                <div key={id} className={`relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-zinc-950 px-1 text-center text-[11px] font-semibold leading-tight ${ON_TYPE}`}>
                  {move.energyDelta ? <ChargedMoveGauge move={move} energy={me.energy} keybind={null} /> : moveName(id)}
                </div>
              );
            })}
            <ul className="grid min-w-0 flex-1 gap-1" style={{ gridTemplateColumns: `repeat(${Math.max(3, team.length)}, minmax(0, 1fr))` }} aria-label={`Pokémon of ${trainerName(followed)}`}>
              {team.map((p, slot) => {
                const hp = me.hp[slot];
                return (
                  <li key={slot} className={`flex min-w-0 flex-col items-center justify-end gap-1 rounded-md px-0.5 pb-1 ${slot === me.slot && standing ? "bg-white/20" : ""}`} title={nameOf(p.pokemonId)}>
                    <SpriteWithFallback
                      src={spriteOf(p.pokemonId).src}
                      fallbackSrc={spriteOf(p.pokemonId).fallback}
                      alt={nameOf(p.pokemonId)}
                      draggable={false}
                      className={`h-9 w-full object-contain ${me.fainted[slot] ? "opacity-30 grayscale" : ""}`}
                    />
                    {hp !== null && p.hp !== null && <Bar value={share(hp, p.hp)} color={getHealthColor(share(hp, p.hp))} className="h-1" />}
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="raid-game-panel shrink-0 pb-1 text-center text-[8px] text-stone-300">PokéChespin Realtime Raid Player · battle by the Pokebattler server</p>
        </div>

        <div className="shrink-0 rounded-2xl border border-stone-600 bg-stone-900 px-3 py-2 text-white">
          <div className="flex items-center gap-2 text-xs tabular-nums">
            <span>{minutes(time)}</span>
            <div className="relative flex-1">
              {replay.phases.map((p) => (
                <span key={p.number} className="absolute top-1/2 h-3 -translate-y-1/2 rounded-sm bg-fuchsia-600/80" style={{ left: `${share(p.start, replay.duration)}%`, width: `${share(p.end - p.start, replay.duration)}%` }} aria-hidden="true" />
              ))}
              <input
                type="range"
                className="battle-replay-range relative block h-8 w-full"
                aria-label="Time in the battle"
                aria-valuetext={minutes(time)}
                min={0}
                max={replay.duration}
                step={100}
                value={time}
                onChange={(event) => jump(Number(event.target.value))}
              />
            </div>
            <span>{minutes(replay.duration)}</span>
          </div>
          <div className="mt-1 flex items-center justify-between gap-1">
            <button type="button" className={control} onClick={restart} aria-label="Restart"><RotateCcw className="h-4 w-4" aria-hidden="true" /></button>
            <button type="button" className={control} onClick={() => jump(time - JUMP_MS)} aria-label="Back 10 seconds">−10s</button>
            <button type="button" className={`${control} w-14`} onClick={toggle} aria-label={running ? "Pause" : "Play"}>
              {running ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="h-5 w-5" aria-hidden="true" />}
            </button>
            <button type="button" className={control} onClick={() => jump(time + JUMP_MS)} aria-label="Forward 10 seconds">+10s</button>
            {replay.kind === "max" && (
              <button type="button" className={control} disabled={!nextPhase} onClick={() => nextPhase && jump(nextPhase.start)} aria-label="Next Max phase">
                <SkipForward className="mr-0.5 h-4 w-4 text-fuchsia-700" aria-hidden="true" />Max
              </button>
            )}
            <div role="group" aria-label="Speed" className="flex overflow-hidden rounded-lg border border-stone-400">
              {SPEEDS.map((s) => (
                <button key={s} type="button" aria-pressed={speed === s} onClick={() => setSpeed(s)} className={`h-10 w-9 text-xs font-semibold ${speed === s ? "bg-amber-50 text-stone-900" : "bg-transparent"}`}>{s}x</button>
              ))}
            </div>
          </div>
        </div>
      </div>
      {wide && cards}
    </div>
  );
}

export default function BattlePlayer({ battle, onClose, ...film }: WatchBattleProps & { onClose: () => void }) {
  const [assets, setAssets] = useState<Assets | null>(null);
  const replay = useMemo(() => {
    try {
      return buildReplay(battle);
    } catch (error) {
      console.error(error);
      return null;
    }
    // The page makes this object again each time it is drawn. While the player is open it is the same battle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let closed = false;
    // Without them there are still the other sprites and plain colours.
    void Promise.allSettled([PoGoAPI.getAllPokemonImagesPB(), PoGoAPI.getAllMovesPB()]).then(([images, moves]) => {
      if (!closed) setAssets({ images: images.status === "fulfilled" ? images.value : {}, moves: moves.status === "fulfilled" ? moves.value : [] });
    });
    return () => {
      closed = true;
    };
  }, []);

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[9998] bg-stone-950" />
        <Dialog.Content
          className="fixed inset-0 z-[9999] mx-auto flex h-[100dvh] max-w-[760px] flex-col gap-2 overflow-y-auto p-2 text-white focus:outline-none sm:py-4"
          style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))", paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus();
          }}
        >
          <div className="mx-auto flex w-full max-w-[430px] shrink-0 items-center justify-between gap-3 min-[900px]:max-w-none">
            <div className="min-w-0 pl-2">
              <Dialog.Title className="text-sm font-semibold">One typical battle in real time</Dialog.Title>
              <Dialog.Description className="text-xs text-stone-300">
                {replay && replay.trainers.length > 1 ? "Choose a trainer to follow." : "As the Pokebattler server played it."}
              </Dialog.Description>
            </div>
            <Dialog.Close className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-500">
              <X className="h-5 w-5" aria-hidden="true" /><span className="sr-only">Close</span>
            </Dialog.Close>
          </div>
          {!replay
            ? <p className="p-6 text-center">This battle cannot be shown.</p>
            : assets ? <Film replay={replay} assets={assets} {...film} /> : <p className="p-6 text-center" role="status">Loading...</p>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
