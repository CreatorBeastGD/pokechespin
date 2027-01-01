"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { PoGoAPI } from "../../lib/PoGoAPI";
import { TEAM_ROLES, chooseTeam, type MaxBattle, type TeamRole } from "../../lib/max-team";
import { OwnerError, isNumber } from "../../lib/pokebox/box";
import { cleanOwner, saveOwner } from "../../lib/pokebox/owner";
import { arrange, fit, formFor, matches, type BattleKind, type BoxPokemon, type Fit, type SlotPokemon } from "../../lib/pokebox/pokemon";
import { readyForMax } from "../../lib/pokebox/team";
import { useOwner, useBox, type BoxState } from "./use-pokebox";

const POKEBOX_PAGE = "https://www.pokebattler.com/pokebox";
const ROWS = 60;

const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400";
const button = `inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium text-white disabled:opacity-50 ${focus}`;
const quiet = `${button} bg-gray-800 hover:bg-gray-700`;
const strong = `${button} bg-blue-700 hover:bg-blue-800`;
const field = `h-11 w-full shrink-0 rounded bg-gray-800 px-2 text-base text-white placeholder:text-gray-400 ${focus}`;
const link = "text-blue-400 hover:underline";
const small = "text-sm text-gray-300";

/** What a team for a role is chosen against. */
export type RoleFill = {
  /** `null` until the boss and both of its attacks are chosen. */
  battle: MaxBattle | null;
  types: any;
  /** The role the team plays, when the page knows it. */
  roleNow?: () => TeamRole | undefined;
};

type PokeboxButtonProps = {
  kind: BattleKind;
  /** The slot this picker shows, counted from 1. */
  slot: number;
  /** How many Pokémon a team can have. */
  teamSize: number;
  pokemonList: any[];
  allMoves: any[];
  imageLinks: any;
  englishText: any;
  /** Only in Max battles. */
  roles?: RoleFill;
  /** Fills the slots from `first` on. `role`: it is a team for this role. */
  onFill: (picks: SlotPokemon[], first: number, role?: TeamRole) => void;
};

/** One button under the normal search; everything about the Pokebox is behind it. Nothing is asked before it is opened. */
export function PokeboxButton(props: PokeboxButtonProps) {
  const [open, setOpen] = useState(false);

  const fill = (picks: SlotPokemon[], first: number, role?: TeamRole) => {
    setOpen(false);
    props.onFill(picks, first, role);
    // The picker starts again with its new Pokémon, so the button that had the focus is gone.
    setTimeout(() => document.querySelector<HTMLElement>("[data-pokebox-button]")?.focus({ preventScroll: true }), 50);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" data-pokebox-button className="mb-2 mr-2 h-10 text-white">
          Import from Pokebox
          <Image unoptimized src="/pokebattler.ico" alt="" width={20} height={20} />
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[92dvh] w-[calc(100%-1rem)] max-w-2xl flex-col gap-3 rounded-lg border-2 border-white bg-black p-4 text-white focus:outline-none dark:border-white dark:bg-black sm:p-6">
        <DialogHeader className="pr-8 text-left">
          <DialogTitle>Import from Pokebox</DialogTitle>
          <DialogDescription className={small}>
            PokéChespin integrates with <a className={link} href="https://pokebattler.com" target="_blank" rel="noopener noreferrer">Pokebattler</a>: import your own Pokémon directly from your Pokebox. No sign-in needed.
          </DialogDescription>
        </DialogHeader>
        <Pokebox {...props} onFill={fill} />
      </DialogContent>
    </Dialog>
  );
}

function Pokebox(props: PokeboxButtonProps) {
  const owner = useOwner();
  const [changing, setChanging] = useState(false);
  const { state, retry } = useBox(owner);

  if (!owner || changing) {
    return <OwnerForm owner={owner} onDone={() => setChanging(false)} onCancel={changing ? () => setChanging(false) : undefined} />;
  }
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 truncate text-sm">
          {isNumber(owner) ? "Pokebox number " : "Pokebox of "}
          <strong>{owner}</strong>
        </p>
        <button type="button" className={quiet} onClick={() => setChanging(true)}>Change</button>
        <button type="button" className={quiet} onClick={() => saveOwner("")}>Remove</button>
      </div>
      {state.status === "ready" && state.pokemon.length > 0 ? <PokemonPicker {...props} box={state.pokemon} /> : <BoxNote state={state} onRetry={retry} />}
    </>
  );
}

function OwnerForm({ owner, onDone, onCancel }: { owner: string; onDone: () => void; onCancel?: () => void }) {
  const [typed, setTyped] = useState(owner);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!cleanOwner(typed)) return;
    saveOwner(typed);
    onDone();
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label htmlFor="pokebox-owner" className="text-sm font-medium">Pokebattler name or number</label>
      <input id="pokebox-owner" autoFocus autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={64} value={typed} onChange={(event) => setTyped(event.target.value)} className={field} />
      <p className={small}>
        Your number is on <a className={link} href="https://www.pokebattler.com/user" target="_blank" rel="noopener noreferrer">your Pokebattler page</a>. Only this browser remembers what you type here.
      </p>
      <div className="flex gap-2">
        <button type="submit" className={strong} disabled={!cleanOwner(typed)}>Open Pokebox</button>
        {onCancel && <button type="button" className={quiet} onClick={onCancel}>Cancel</button>}
      </div>
      <p className="text-xs text-gray-300">
        A Pokebattler <a className={link} href="https://pokebattler.com/user/subscription?promo=POKECHESPIN20" target="_blank" rel="noopener noreferrer">subscription</a> gives more Pokebox slots and supports PokéChespin, with 20% off the first month.
      </p>
    </form>
  );
}

function BoxNote({ state, onRetry }: { state: BoxState; onRetry: () => void }) {
  if (state.status === "loading") {
    return (
      <p role="status" className="py-8 text-center text-sm">
        {state.waitSeconds === null ? "Loading the Pokebox..." : `Pokebattler is busy. Trying again in ${state.waitSeconds} seconds...`}
      </p>
    );
  }
  if (state.status === "ready") {
    return (
      <Note title="This Pokebox is empty">
        Add Pokémon in <a className={link} href={POKEBOX_PAGE} target="_blank" rel="noopener noreferrer">your Pokebox at Pokebattler</a>, then
        <RetryButton onRetry={onRetry} label="Look again" />
      </Note>
    );
  }
  if (state.error instanceof OwnerError) {
    return state.error.kind === "unknown" ? (
      <Note title="Not found">Pokebattler has no trainer with exactly this name or number. Check it with Change.</Note>
    ) : (
      <Note title="Several trainers have this name">Use Change and enter your number from <a className={link} href="https://www.pokebattler.com/user" target="_blank" rel="noopener noreferrer">your Pokebattler page</a>.</Note>
    );
  }
  return (
    <Note title={state.busy ? "Pokebattler is busy right now" : "The Pokebox could not be loaded"}>
      {state.busy ? "Please try again in a minute." : "Please try again."}
      <RetryButton onRetry={onRetry} label="Try again" />
    </Note>
  );
}

function RetryButton({ onRetry, label }: { onRetry: () => void; label: string }) {
  return <span className="mt-3 block"><button type="button" className={quiet} onClick={onRetry}>{label}</button></span>;
}

function Note({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="alert" className="rounded-lg border border-gray-200 p-4 text-sm">
      <p className="mb-1 font-semibold">{title}</p>
      <div>{children}</div>
    </div>
  );
}

/** One tap for a whole team, for one of the three roles. */
function RoleButtons({ box, teamSize, pokemonList, allMoves, englishText, roles, onFill }: PokeboxButtonProps & { box: BoxPokemon[]; roles: RoleFill }) {
  const [problem, setProblem] = useState("");
  const { battle, types } = roles;
  const ready = useMemo(() => readyForMax(box, (one) => fit(one, "max", { pokemonList, allMoves }).slot), [box, pokemonList, allMoves]);
  const now = roles.roleNow?.();

  if (!battle) return <p className={small}>Choose the boss and its attacks first, then one tap fills the team for a role.</p>;
  if (!ready.length) return <p className={small}>No Pokémon in this Pokebox can Dynamax and has its attacks. A team for a role needs them.</p>;
  const fill = (role: TeamRole) => {
    try {
      const places = chooseTeam(ready.map((one) => one.member), battle, role, { pokemon: pokemonList, moves: allMoves, types });
      if (places.length) return onFill(places.map((place) => ready[place].pick), 1, role);
    } catch (error) {
      console.error(error);
    }
    setProblem("No team could be chosen against this boss.");
  };
  return (
    <div role="group" aria-labelledby="pokebox-roles" className="flex flex-col gap-2 rounded-lg border border-gray-200 p-3">
      <p id="pokebox-roles" className="text-sm font-medium">Fill the team for a role against {PoGoAPI.getPokemonNamePB(battle.boss.pokemonId, englishText) ?? "this boss"}</p>
      <div className="grid grid-cols-3 gap-2">
        {TEAM_ROLES.map(({ role, name }) => (
          <button key={role} type="button" className={`${strong} min-w-0 !px-1 ${role === now ? "ring-2 ring-white" : ""}`} onClick={() => fill(role)}>{name}</button>
        ))}
      </div>
      {now && <p className={small}>This trainer plays as {TEAM_ROLES.find(({ role }) => role === now)?.name.toLowerCase()}.</p>}
      {ready.length < teamSize && (
        <p className="text-sm text-amber-300">Only {ready.length} Pokémon of this Pokebox can Dynamax and {ready.length === 1 ? "has its" : "have their"} attacks. The other slots stay as they are.</p>
      )}
      {problem && <p role="alert" className="text-sm text-amber-300">{problem}</p>}
    </div>
  );
}

function PokemonPicker(props: PokeboxButtonProps & { box: BoxPokemon[] }) {
  const { box, kind, slot, teamSize, pokemonList, allMoves, imageLinks, englishText, roles, onFill } = props;
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState(ROWS);
  const [several, setSeveral] = useState(false);
  const [chosen, setChosen] = useState<string[]>([]);
  const list = useRef<HTMLUListElement>(null);

  const entries = useMemo(() => {
    const ids = new Set(pokemonList.map((pokemon) => pokemon.pokemonId));
    const known = (id: string) => ids.has(id);
    return arrange(box, kind, known).map((pokemon) => {
      const id = formFor(pokemon, kind, known);
      return { pokemon, id, name: known(id) ? PoGoAPI.getPokemonNamePB(id, englishText) : PoGoAPI.formatMoveName(id) };
    });
  }, [box, kind, pokemonList, englishText]);

  const found = entries.filter(({ pokemon, name, id }) => matches(search, pokemon.nickname, name, id));
  const fitOf = (pokemon: BoxPokemon) => fit(pokemon, kind, { pokemonList, allMoves });

  const tap = (key: string, one: Fit) => {
    if (!one.slot) return;
    if (!several) return onFill([one.slot], slot);
    setChosen((before) => (before.includes(key) ? before.filter((other) => other !== key) : before.length < teamSize ? [...before, key] : before));
  };
  const fillTeam = () => {
    const picks = chosen.map((key) => fitOf(box.find((pokemon) => pokemon.key === key)!).slot);
    onFill(picks.filter((pick): pick is SlotPokemon => pick !== null), 1);
  };

  return (
    <>
      {kind === "max" && roles && !several && <RoleButtons {...props} roles={roles} />}
      <input type="search" aria-label="Search your Pokebox" placeholder="Search by name or species" value={search}
        onChange={(event) => { setSearch(event.target.value); setRows(ROWS); list.current?.scrollTo(0, 0); }} className={field} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={small} role="status">
          {several ? `Choose up to ${teamSize}: they fill the team from slot 1.` : `Tap one to put it in slot ${slot}.`}
        </p>
        <button type="button" className={quiet} aria-pressed={several} onClick={() => { setSeveral(!several); setChosen([]); }}>
          {several ? "Choose one" : "Choose several"}
        </button>
      </div>
      <ul ref={list} className="flex min-h-0 flex-1 flex-wrap content-start justify-center gap-3 overflow-y-auto rounded-lg border border-gray-200 p-3">
        {found.slice(0, rows).map(({ pokemon, id, name }) => (
          <Tile key={pokemon.key} pokemon={pokemon} name={name} id={id} picture={PoGoAPI.getPokemonImageByID(id, imageLinks, pokemon.shiny)} one={fitOf(pokemon)} kind={kind}
            place={several ? chosen.indexOf(pokemon.key) + 1 : null} full={chosen.length >= teamSize} onTap={tap} />
        ))}
        {found.length === 0 && <li className="w-full p-4 text-center text-sm">No Pokémon with this name in the Pokebox.</li>}
        {found.length > rows && (
          <li className="w-full p-2 text-center"><button type="button" className={quiet} onClick={() => setRows(rows + ROWS)}>Show more ({found.length - rows})</button></li>
        )}
      </ul>
      {several && (
        <button type="button" className={`${strong} shrink-0`} disabled={chosen.length === 0} onClick={fillTeam}>
          {chosen.length === 0 ? "Nothing chosen yet" : chosen.length === 1 ? "Put 1 in slot 1" : `Put ${chosen.length} in slots 1 to ${chosen.length}`}
        </button>
      )}
    </>
  );
}

type TileProps = {
  pokemon: BoxPokemon;
  id: string;
  name: string;
  picture: string;
  one: Fit;
  kind: BattleKind;
  /** Its place in the team, 0 when it is not chosen, `null` when only one can be chosen. */
  place: number | null;
  full: boolean;
  onTap: (key: string, one: Fit) => void;
};

/** The colours that the pictures have everywhere on this site. */
const background = (id: string) =>
  PoGoAPI.IsShadow(id) ? "bg-gradient-to-t from-purple-900 to-violet-100"
    : PoGoAPI.IsMega(id) ? "bg-gradient-to-br from-red-200 via-green-200 to-blue-200"
      : PoGoAPI.IsPrimal(id) ? "bg-gradient-to-br from-blue-500 to-red-500" : "bg-white";

function Tile({ pokemon, id, name, picture, one, kind, place, full, onTap }: TileProps) {
  const { slot, unknownMoves } = one;
  const moves = slot ? [slot.fastMove, slot.chargedMove, slot.secondChargedMove].filter(Boolean).map((move) => PoGoAPI.formatMoveName(move.moveId)) : [];
  const coin = kind === "max" && (pokemon.gigantamax ? "gigantamax" : pokemon.dynamax ? "dynamax" : null);
  const marks = [
    slot && kind === "raid" && PoGoAPI.IsMega(slot.pokemon.pokemonId) && `Mega level ${slot.megaLevel}`,
    coin && `Max Moves ${pokemon.maxMoves.join("/")}`,
    kind === "max" && !coin && "Not a Dynamax Pokémon",
    pokemon.bestBuddy && "Best Buddy",
    pokemon.unavailable && "Marked unavailable",
  ].filter(Boolean);
  return (
    <li className="flex">
      <button type="button" disabled={!slot || (full && place === 0)} aria-pressed={place === null ? undefined : place > 0} onClick={() => onTap(pokemon.key, one)}
        className={`flex w-32 flex-col items-center gap-1 rounded-lg border-2 p-1.5 text-center text-xs text-gray-200 enabled:hover:bg-gray-800 disabled:opacity-60 ${focus} ${place ? "border-blue-400 bg-gray-800" : "border-transparent"}`}>
        <span className={`relative flex h-[100px] w-[100px] shrink-0 items-center justify-center rounded-lg border border-gray-200 ${background(id)}`}>
          {picture && <Image unoptimized loading="lazy" src={picture} alt="" width={92} height={92} className="h-[92px] w-[92px] object-scale-down" />}
          {coin && <Image unoptimized loading="lazy" src={`https://static.pokebattler.com/images/${coin}_coin.png`} alt={coin === "dynamax" ? "Dynamax" : "Gigantamax"} width={20} height={20} className="absolute bottom-1 left-1 h-5 w-5 object-scale-down" />}
          {place !== null && (
            <span aria-hidden className={`absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full border text-sm ${place ? "border-white bg-blue-700 text-white" : "border-gray-500 bg-white/80"}`}>
              {place > 0 && place}
            </span>
          )}
        </span>
        <span className="text-sm font-medium leading-tight text-white">{name}</span>
        {pokemon.nickname && <span className="max-w-full break-words">&quot;{pokemon.nickname}&quot;</span>}
        <span>Lv. {slot ? slot.stats[0] : pokemon.level} | {pokemon.ivs.join("/")}</span>
        {pokemon.cp > 0 && <span>CP {pokemon.cp}</span>}
        {moves.length > 0 && <span>{moves.join(", ")}</span>}
        {marks.map((mark) => <span key={String(mark)} className="text-gray-300">{mark}</span>)}
        {!slot && <span>This calculator does not have this Pokémon yet.</span>}
        {unknownMoves.length > 0 && <span className="text-amber-300">Not known here: {unknownMoves.map((move) => PoGoAPI.formatMoveName(move)).join(", ")}.{slot && (!slot.fastMove || !slot.chargedMove) && " Choose a move after the import."}</span>}
      </button>
    </li>
  );
}
