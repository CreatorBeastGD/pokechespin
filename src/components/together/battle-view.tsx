"use client";

/** The picture of a battle at one moment, in the look of the realtime raid player. */
import { memo, useEffect, useMemo, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { Shield } from "lucide-react";
import type { Job } from "../../../lib/max-team";
import type { BattleSetup, BattleState, MemberState, SeatState } from "../../../lib/multiplayer/types";
import { moveName, moveOf, pokemonName, pokemonOf, type GameData } from "./data";
import { JobTag } from "./jobs";
import type { ShownEvent } from "./feed";
import { Background, Picture, SwapPicture, beat, healthColor, shadowFilter, spriteFor, typeClass, typeColor, type Sprite } from "./sprites";
import { TIERS, seatName } from "./setup";
import { clock } from "./styles";

/** How long numbers and messages stay. */
const POPUP_MS = 600;
const MESSAGE_MS = 3000;

/** White text that can be read on every type colour. */
const ON_TYPE = "text-white [text-shadow:0_0_3px_#000,0_1px_2px_#000]";

const share = (part: number, whole: number) => Math.max(0, Math.min(100, (part / whole) * 100));
const health = (m: MemberState) => share(m.hp, m.maxHp);
export const isOut = (seat: SeatState) => seat.members.every((m) => m.fainted);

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

function Bar({ value, color, className = "h-1.5" }: { value: number; color: string; className?: string }) {
  return (
    <span className={`block w-full overflow-hidden rounded-full bg-stone-300 ${className}`}>
      <span className={`block h-full transition-[width,background-color] duration-100 ${color}`} style={{ width: `${value}%` }} />
    </span>
  );
}

const ShieldMark = ({ hp, className }: { hp: number; className: string }) => (
  <span className={`flex items-center rounded bg-sky-700 px-1 text-white ${className}`}>
    <Shield className="mr-0.5 h-2.5 w-2.5" aria-hidden="true" /><span className="sr-only">Shield </span>{hp}
  </span>
);

type CardProps = { name: string; pokemon: string; sprite: Sprite; filter?: string; hp: number; shield: number; damage: number; left: number; size: number; grown: number; note: string; noteClass: string; out: boolean; aimed: boolean };

/** Another trainer, small. */
const TrainerCard = memo(function TrainerCard({ name, pokemon, sprite, filter, hp, shield, damage, left, size, grown, note, noteClass, out, aimed }: CardProps) {
  return (
    <li className={`relative flex min-w-0 flex-col items-center gap-0.5 rounded-xl border bg-black/50 px-1.5 pb-1.5 pt-1 text-center text-white ${aimed ? "border-red-500" : "border-stone-600"}`}>
      <span className="flex w-full items-center justify-between gap-1 text-[11px] font-semibold leading-4">
        <span className="truncate">{name}</span>
        <span className="shrink-0 text-stone-300">{left}/{size}<span className="sr-only"> Pokémon left</span></span>
      </span>
      <Picture src={sprite.front} fallback={sprite.fallback} className={`h-10 w-10 object-contain transition-opacity ${out ? "opacity-30 grayscale" : ""}`} style={{ filter: out ? undefined : filter, scale: out ? 1 : 1 + 0.35 * grown }} />
      {shield > 0 && <ShieldMark hp={shield} className="absolute right-1 top-6 text-[9px] leading-4" />}
      <Bar value={hp} color={healthColor(hp)} />
      <span className={`h-4 w-full truncate rounded px-0.5 text-[10px] font-semibold leading-4 ${note ? noteClass : ""}`}>{note || pokemon}</span>
      <span className="text-[10px] leading-3 tabular-nums text-stone-300">{damage} dmg</span>
    </li>
  );
});

/** A button of the game acts when it is touched, not when it is let go. Enter and Space work too. */
export const onPress = (act: () => void) => ({
  onPointerDown: act,
  onClick: (event: { detail: number }) => {
    if (event.detail === 0) act();
  },
});

export const KeyHint = ({ children }: { children: ReactNode }) => (
  <span className="pointer-events-none absolute left-1 top-1 z-10 rounded bg-black/60 px-1 text-[9px] leading-4 text-white">{children}</span>
);

/** The inside of a charged attack's button: its name and how much energy there is for it. */
function Charge({ move, energy, keyName }: { move: any; energy: number; keyName: string | null }) {
  const cost = -(move.energyDelta ?? -100) || 100;
  const parts = Math.max(1, Math.floor(100 / cost));
  const full = Math.min(parts, Math.floor(energy / cost));
  const rising = full === parts ? 100 : share(energy - full * cost, cost);
  return (
    <>
      <span className={`pointer-events-none absolute inset-0 ${typeClass(move)} transition-opacity`} style={{ opacity: full / parts }} aria-hidden="true" />
      <span className={`pointer-events-none absolute inset-x-0 bottom-0 ${typeClass(move)} transition-[height]`} style={{ height: `${rising}%` }} aria-hidden="true" />
      <span className="relative z-10">{moveName(move.moveId)}</span>
      {parts > 1 && <span className="pointer-events-none absolute right-1 top-1 z-10 rounded bg-black/60 px-1 text-[9px] leading-4">{full}/{parts}</span>}
      {keyName && <KeyHint>{keyName}</KeyHint>}
    </>
  );
}

const Popup = ({ className, children }: { className: string; children: ReactNode }) => (
  <p className={`damagePanel absolute z-10 rounded-lg px-2 py-1 text-center text-base font-semibold leading-tight text-white shadow ${className}`}>{children}</p>
);

export type ViewControls = {
  onCharged: (which: "charged" | "charged2") => void;
  onSwap: (slot: number) => void;
  canCharge: (which: "charged" | "charged2") => boolean;
  canSwap: (slot: number) => boolean;
  /** The keys of the buttons, or `null` when they are not shown. */
  keyOf: (action: "charged" | "charged2" | "swap1" | "swap2" | "swap3") => string | null;
  /** For taps and swipes on the field. */
  field: ComponentPropsWithoutRef<"div">;
};

type ViewProps = {
  setup: BattleSetup;
  data: GameData;
  you: number;
  state: BattleState;
  /** The clock of the battle and that of the page. */
  t: number;
  now: number;
  events: ShownEvent[];
  /** What each of your Pokémon is for. */
  jobs: (Job | null)[];
  /** In a Max phase the Pokémon grow: 0 at its start, 1 when its entrance is over. */
  grown: number;
  /** The announced attack can be dodged now. */
  alarm: boolean;
  /** Shown in the middle of the field. */
  banner: ReactNode;
  controls: ViewControls;
  /** Under the picture. */
  children: ReactNode;
};

export function BattleView({ setup, data, you, state, t, now, events, jobs, grown, alarm, banner, controls, children }: ViewProps) {
  const wide = useWide();
  const [still] = useState(() => localStorage.getItem("raidGameTopographyDisabled") === "true" || window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const sprites = useMemo(() => {
    const ids = new Set([setup.boss.pokemonId, ...setup.seats.flatMap((s) => s.team.map((m) => m.pokemonId))]);
    return new Map([...ids].map((id): [string, Sprite] => [id, spriteFor(data, id)]));
  }, [setup, data]);
  const spriteOf = (id: string) => sprites.get(id) ?? spriteFor(data, id);
  const nameOf = (id: string) => pokemonName(data, id);
  const moveIn = (id: string) => moveOf(data, id);
  const who = (seat: number) => seatName(setup, seat, you);

  const { boss, seats } = state;
  const me = seats[you];
  const team = setup.seats[you].team;
  const own = me.members[me.active];
  const ownId = team[me.active].pokemonId;
  const out = isOut(me);
  const over = state.stage === "won" || state.stage === "lost";
  const phase = state.stage === "max";
  const bossId = setup.boss.pokemonId;
  const bossPokemon = pokemonOf(data, bossId);
  const color = typeColor(bossPokemon?.type) ?? "#4fff60";

  const recent = events.filter((e) => now - e.at < POPUP_MS);
  const landed = recent.findLast(({ event: e }) => e.kind === "hit" && e.from === you && e.damage > 0);
  const taken = recent.findLast(({ event: e }) => e.kind === "hit" && e.to === you);
  const healed = recent.filter(({ event: e }) => e.kind === "heal" && e.to === you && e.amount > 0);

  /** Everybody else's attacks are on their cards; here is what one should not miss. */
  const textOf = ({ event: e }: ShownEvent): string => {
    switch (e.kind) {
      case "faint": return `${who(e.seat)}: a Pokémon fainted`;
      case "orb": return `${who(e.seat)}: Max orb`;
      case "shield": return `${who(e.from)}: Max Guard`;
      case "heal": return e.to === e.from ? `${who(e.from)}: Max Spirit` : "";
      case "enraged": return "The boss is getting desperate";
      case "desperate": return "The boss attacks harder now!";
      default: return "";
    }
  };
  const messages = events.filter((e) => now - e.at < MESSAGE_MS).map((e) => ({ id: e.id, text: textOf(e) })).filter((m) => m.text).slice(-4);

  const { next } = boss;
  const aim = !next ? "" : next.target === null ? "Spread attack: hits everybody" : next.target !== you ? `Focus attack on ${who(next.target)}` : next.dodged ? "Focus attack: dodged!" : "Focus attack on you";
  const move = me.move;
  const attacking = move && move.kind !== "dodge" && move.kind !== "swap" && t < move.endsAt;
  const movement = out ? "opacity-30 grayscale" : move?.kind === "dodge" && t < move.startedAt + 400 ? "pokemon-ally-dodging" : attacking ? "raid-ally-attacking" : "";
  const bossHealth = share(boss.hp, boss.maxHp);

  const noteOf = (seat: SeatState, i: number): [string, string] => {
    if (isOut(seat)) return ["Cheering", "bg-stone-700"];
    if (phase && state.maxTurn === 0) return ["", ""];
    if (phase) return seat.chosen >= state.maxTurn ? ["Ready", "bg-fuchsia-700"] : ["Choosing", "bg-stone-700"];
    // A dodge is over in one turn, so it is the event that tells.
    if (recent.some(({ event: e }) => e.kind === "dodge" && e.seat === i)) return ["Dodge", "bg-stone-700"];
    if (seat.move?.kind === "charged" || seat.move?.kind === "charged2") return [moveName(seat.move.id), `${typeClass(moveIn(seat.move.id))} ${ON_TYPE}`];
    return ["", ""];
  };
  const others = seats.map((seat, i) => ({ seat, i })).filter(({ i }) => i !== you);
  const cards = others.length > 0 && (
    <ul aria-label="The other trainers" className={wide ? "grid w-[150px] shrink-0 content-start gap-2" : "grid gap-1.5 px-3 pb-2"} style={wide ? undefined : { gridTemplateColumns: `repeat(${others.length}, minmax(0, 1fr))` }}>
      {others.map(({ seat, i }) => {
        const member = seat.members[seat.active];
        const { pokemonId } = setup.seats[i].team[seat.active];
        const [note, noteClass] = noteOf(seat, i);
        return (
          <TrainerCard
            key={i}
            name={who(i)}
            pokemon={nameOf(pokemonId)}
            sprite={spriteOf(pokemonId)}
            filter={shadowFilter(pokemonId)}
            hp={health(member)}
            shield={member.shield}
            damage={seat.damage}
            left={seat.members.filter((m) => !m.fainted).length}
            size={seat.members.length}
            // In tenths: a card is drawn anew only when something on it changes.
            grown={Math.round(grown * 10) / 10}
            note={note}
            noteClass={noteClass}
            out={isOut(seat)}
            aimed={next?.target === i}
          />
        );
      })}
    </ul>
  );

  const charged = [["charged", team[me.active].chargedMove], ["charged2", team[me.active].secondChargedMove]] as const;
  return (
    <div className="together-battle flex min-h-0 flex-1 justify-center gap-3">
      <div className="flex min-h-0 w-full max-w-[430px] flex-col gap-2">
        <div className="raid-game-background relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border border-stone-600 text-white shadow-xl" style={{ backgroundColor: color }}>
          <Background color={color} second={typeColor(bossPokemon?.type2)} still={still} />
          {phase && <div className="pointer-events-none absolute inset-0 z-0 bg-fuchsia-900/50" aria-hidden="true" />}
          {alarm && <div className="together-alarm pointer-events-none absolute inset-0 z-30 rounded-3xl" aria-hidden="true" />}

          <div className="raid-game-panel shrink-0 px-4 pb-2 pt-3">
            <div className="mb-1.5 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{nameOf(bossId)}</p>
                <p className="flex items-center justify-between gap-2 text-xs text-stone-300">
                  <span className="truncate">{TIERS.find((tier) => tier.mode === setup.raidMode)?.name}</span>
                  {(boss.desperate || boss.enraged) && <span className="shrink-0 rounded bg-red-600 px-1 font-semibold text-white">{boss.desperate ? "Stronger" : "Desperate"}</span>}
                  <span className="shrink-0 font-semibold tabular-nums text-white">{boss.hp} / {boss.maxHp} HP</span>
                </p>
              </div>
              <strong className="shrink-0 rounded-full bg-stone-200 px-3 py-1 text-sm tabular-nums text-black">{clock(t)}</strong>
            </div>
            <Bar value={bossHealth} color={healthColor(bossHealth)} className="h-3" />
            <div className="mt-2 flex items-center gap-2 text-[11px] font-semibold">
              <span className="w-24 shrink-0">{phase ? `Max phase ${state.maxPhase}` : `Max Meter ${Math.floor(state.maxMeter)}%`}</span>
              <Bar value={phase ? 100 : state.maxMeter} color="bg-fuchsia-500" className="h-2" />
            </div>
          </div>
          {!wide && <div className="raid-game-panel shrink-0">{cards}</div>}

          <div {...controls.field} data-field className="raid-game-stage min-h-[200px] flex-1 cursor-pointer touch-none overflow-hidden">
            <div className="absolute left-3 top-1 z-10 w-[46%] space-y-1 text-[11px] font-semibold leading-tight text-white drop-shadow-md" aria-live="polite">
              {messages.map((m) => <p key={m.id}>{m.text}</p>)}
            </div>
            <Picture
              src={spriteOf(bossId).front}
              fallback={spriteOf(bossId).fallback}
              alt={nameOf(bossId)}
              className={`pointer-events-none absolute right-[8%] top-[5%] h-[42%] max-h-44 w-36 object-contain drop-shadow-lg transition-opacity sm:w-44 ${state.stage === "won" ? "opacity-0" : ""} ${next && t >= next.castsAt && t < next.hitsAt ? "raid-enemy-attacking" : ""}`}
              style={{ filter: shadowFilter(bossId), animationDuration: next ? beat(moveIn(next.id)) : undefined }}
            />
            {landed?.event.kind === "hit" && <Popup key={landed.id} className="right-[12%] top-[24%] bg-red-400/80">{landed.event.damage} HP</Popup>}
            {next && !over && (
              <div className="absolute right-3 top-[46%] z-10 max-w-[46%]" role="status">
                <p className={`rounded-lg px-2 py-1 text-right text-sm font-semibold leading-tight text-white shadow ${next.target === you ? "bg-red-700" : "bg-black/80"}`}>
                  {moveName(next.id)} <span className="block break-words text-xs font-normal">{aim}</span>
                </p>
                <span className="mt-1 block h-2 overflow-hidden rounded-full bg-black/60" aria-hidden="true">
                  <span className={`block h-full origin-left ${next.target === you ? "bg-red-500" : "bg-stone-200"}`} style={{ transform: `scaleX(${share(next.hitsAt - t, next.hitsAt - next.announcedAt) / 100})` }} />
                </span>
              </div>
            )}

            <SwapPicture
              swapKey={String(me.active)}
              src={spriteOf(ownId).back}
              fallback={spriteOf(ownId).fallback}
              alt={nameOf(ownId)}
              filter={shadowFilter(ownId)}
              animationDuration={attacking ? beat(moveIn(move.id)) : undefined}
              className={`pointer-events-none absolute bottom-[7%] left-[7%] h-[40%] max-h-48 w-40 sm:w-48 ${movement}`}
              spriteClassName={`absolute inset-0 h-full w-full object-contain ${phase && !out ? "together-max" : "drop-shadow-xl"}`}
              size={out ? 1 : 1 + 0.6 * grown}
            />
            {taken?.event.kind === "hit" && (
              <Popup key={taken.id} className="bottom-[32%] left-[45%] bg-red-500/90">
                {taken.event.damage ? `${taken.event.damage} HP` : "Shield holds"}{taken.event.dodged && ", dodged"}
              </Popup>
            )}
            {healed.length > 0 && (
              <Popup key={healed[0].id} className="bottom-[32%] left-[45%] bg-green-600">+{healed.reduce((sum, { event: e }) => sum + (e.kind === "heal" ? e.amount : 0), 0)} HP</Popup>
            )}
            <div className="absolute bottom-[50%] left-3 z-10 w-[44%] max-w-44 text-[11px] font-semibold text-white drop-shadow-md">
              <div className="mb-1 flex justify-between gap-2">
                <span className="truncate">{nameOf(ownId)}</span>
                <span className="shrink-0 tabular-nums">{own.hp} / {own.maxHp} HP</span>
              </div>
              <Bar value={health(own)} color={healthColor(health(own))} className="h-3" />
              <div className="mt-1 flex items-center gap-1">
                <Bar value={own.energy} color="bg-blue-500" className="h-1.5" />
                {own.shield > 0 && <ShieldMark hp={own.shield} className="shrink-0 text-[10px] leading-4" />}
              </div>
            </div>
            {attacking && move.kind !== "fast" && !over && (
              <p className="absolute bottom-[2%] left-4 z-10 rounded-lg bg-black/80 px-2 py-1 text-sm font-semibold leading-tight text-white shadow">{moveName(move.id)}</p>
            )}
            {banner && (
              <div className={`pointer-events-none absolute inset-0 z-20 flex justify-center px-4 text-center ${phase ? "items-start pt-2" : "items-center"}`}>
                <div className="rounded-xl bg-black/80 px-4 py-2 text-lg font-semibold text-stone-200" role="status">{banner}</div>
              </div>
            )}
          </div>

          <div className="raid-game-panel flex shrink-0 items-stretch gap-2 px-3 pb-2 pt-1">
            {charged.map(([which, id]) => id && (
              <button
                key={which}
                type="button"
                disabled={!controls.canCharge(which)}
                className={`relative flex h-16 w-[68px] shrink-0 touch-manipulation items-center justify-center overflow-hidden rounded-md border-2 bg-zinc-950 px-1 text-center text-[11px] font-semibold leading-tight ${ON_TYPE} ${controls.keyOf(which) ? "pt-3" : ""} ${controls.canCharge(which) ? "border-white" : "border-transparent opacity-80"}`}
                {...onPress(() => controls.onCharged(which))}
              >
                <Charge move={moveIn(id)} energy={own.energy} keyName={controls.keyOf(which)} />
              </button>
            ))}
            <ul className="grid min-w-0 flex-1 gap-1" style={{ gridTemplateColumns: `repeat(${team.length}, minmax(0, 1fr))` }} aria-label="Your Pokémon">
              {team.map(({ pokemonId }, slot) => {
                const member = me.members[slot];
                const can = controls.canSwap(slot);
                const keyName = controls.keyOf(`swap${slot + 1}` as "swap1");
                return (
                  <li key={slot} className="min-w-0" title={nameOf(pokemonId)}>
                    <button
                      type="button"
                      disabled={!can}
                      aria-label={`Swap to ${nameOf(pokemonId)}`}
                      className={`relative flex h-full w-full min-w-0 touch-manipulation flex-col items-center justify-end gap-1 rounded-md border px-0.5 pb-1 ${slot === me.active && !out ? "bg-white/20" : ""} ${can ? "border-white/60" : "border-transparent"}`}
                      {...onPress(() => controls.onSwap(slot))}
                    >
                      <Picture src={spriteOf(pokemonId).front} fallback={spriteOf(pokemonId).fallback} className={`h-9 w-full object-contain ${member.fainted ? "opacity-30 grayscale" : ""}`} />
                      <Bar value={health(member)} color={healthColor(health(member))} className="h-1" />
                      {jobs[slot] && <JobTag job={jobs[slot].job} className="w-full truncate !px-0 text-[10px] leading-4" />}
                      {keyName && <KeyHint>{keyName}</KeyHint>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        {children}
      </div>
      {wide && cards}
    </div>
  );
}
