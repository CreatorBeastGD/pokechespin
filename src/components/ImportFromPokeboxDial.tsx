"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import Image from "next/image";
import { Package } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { PoGoAPI } from "../../lib/PoGoAPI";
import { OwnerError, isNumber } from "../../lib/pokebox/box";
import { cleanOwner, saveOwner } from "../../lib/pokebox/owner";
import { arrange, fit, formFor, matches, type BattleKind, type BoxPokemon, type Fit, type SlotPokemon } from "../../lib/pokebox/pokemon";
import { useOwner, useBox, type BoxState } from "./use-pokebox";

const POKEBOX_PAGE = "https://www.pokebattler.com/pokebox";
const ROWS = 60;

const button = "inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400 disabled:opacity-50";
const quiet = `${button} border border-gray-300 bg-white text-gray-900 hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100 dark:hover:bg-gray-800`;
const strong = `${button} bg-blue-700 text-white hover:bg-blue-800`;
const field = "h-11 w-full shrink-0 rounded-md border border-gray-400 bg-white px-3 text-base text-gray-900 placeholder:text-gray-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:placeholder:text-gray-400";
const link = "text-blue-700 underline dark:text-blue-400";
const small = "text-sm text-gray-600 dark:text-gray-300";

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
  /** Fills the slots from `first` on. */
  onFill: (picks: SlotPokemon[], first: number) => void;
};

/** One quiet button; everything about the Pokebox is behind it. Nothing is asked before it is opened. */
export function PokeboxButton(props: PokeboxButtonProps) {
  const [open, setOpen] = useState(false);

  const fill = (picks: SlotPokemon[], first: number) => {
    setOpen(false);
    props.onFill(picks, first);
    // The picker starts again with its new Pokémon, so the button that had the focus is gone.
    setTimeout(() => document.querySelector<HTMLElement>("[data-pokebox-button]")?.focus({ preventScroll: true }), 50);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" data-pokebox-button className={`${quiet} mb-2`}>
          <Package className="h-4 w-4" aria-hidden />
          Import from Pokebox
        </button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[92dvh] w-[calc(100%-1rem)] max-w-xl flex-col gap-3 rounded-lg focus:outline-none border-gray-300 bg-white p-4 text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 sm:p-6">
        <DialogHeader className="pr-8 text-left">
          <DialogTitle>Import from Pokebox</DialogTitle>
          <DialogDescription className={small}>Your own Pokémon from your Pokebox at Pokebattler. No sign-in needed.</DialogDescription>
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
      <p className="text-xs text-gray-600 dark:text-gray-400">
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
    <div role="alert" className="rounded-md border border-gray-300 p-4 text-sm dark:border-gray-700">
      <p className="mb-1 font-semibold">{title}</p>
      <div>{children}</div>
    </div>
  );
}

function PokemonPicker({ box, kind, slot, teamSize, pokemonList, allMoves, imageLinks, englishText, onFill }: PokeboxButtonProps & { box: BoxPokemon[] }) {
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
      <ul ref={list} className="min-h-0 flex-1 divide-y divide-gray-200 overflow-y-auto rounded-md border border-gray-300 dark:divide-gray-700 dark:border-gray-700">
        {found.slice(0, rows).map(({ pokemon, id, name }) => (
          <Row key={pokemon.key} pokemon={pokemon} name={name} picture={PoGoAPI.getPokemonImageByID(id, imageLinks, pokemon.shiny)} one={fitOf(pokemon)} kind={kind}
            place={several ? chosen.indexOf(pokemon.key) + 1 : null} full={chosen.length >= teamSize} onTap={tap} />
        ))}
        {found.length === 0 && <li className="p-4 text-sm">No Pokémon with this name in the Pokebox.</li>}
        {found.length > rows && (
          <li className="p-2 text-center"><button type="button" className={quiet} onClick={() => setRows(rows + ROWS)}>Show more ({found.length - rows})</button></li>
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

type RowProps = {
  pokemon: BoxPokemon;
  name: string;
  picture: string;
  one: Fit;
  kind: BattleKind;
  /** Its place in the team, 0 when it is not chosen, `null` when only one can be chosen. */
  place: number | null;
  full: boolean;
  onTap: (key: string, one: Fit) => void;
};

function Row({ pokemon, name, picture, one, kind, place, full, onTap }: RowProps) {
  const { slot, unknownMoves } = one;
  const moves = slot ? [slot.fastMove, slot.chargedMove, slot.secondChargedMove].filter(Boolean).map((move) => PoGoAPI.formatMoveName(move.moveId)) : [];
  const marks = [
    slot && kind === "raid" && PoGoAPI.IsMega(slot.pokemon.pokemonId) && `Mega level ${slot.megaLevel}`,
    kind === "max" && (pokemon.gigantamax || pokemon.dynamax) && `${pokemon.gigantamax ? "Gigantamax" : "Dynamax"}, Max Moves ${pokemon.maxMoves.join("/")}`,
    kind === "max" && !pokemon.gigantamax && !pokemon.dynamax && "Not a Dynamax Pokémon",
    pokemon.bestBuddy && "Best Buddy",
    pokemon.unavailable && "Marked unavailable",
  ].filter(Boolean);
  return (
    <li>
      <button type="button" disabled={!slot || (full && place === 0)} aria-pressed={place === null ? undefined : place > 0} onClick={() => onTap(pokemon.key, one)}
        className={`flex w-full items-center gap-3 p-2 text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600 enabled:hover:bg-gray-100 disabled:opacity-60 dark:focus-visible:outline-blue-400 dark:enabled:hover:bg-gray-800 ${place ? "bg-blue-100 dark:bg-blue-950" : ""}`}>
        <span className="flex h-12 w-12 shrink-0 items-center justify-center">
          {picture && <Image unoptimized loading="lazy" src={picture} alt="" width={48} height={48} className="h-12 w-12 object-contain" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">
            {name}
            {pokemon.nickname && <span className="font-normal text-gray-600 dark:text-gray-300"> &quot;{pokemon.nickname}&quot;</span>}
          </span>
          <span className={`block ${small}`}>Level {slot ? slot.stats[0] : pokemon.level}, IVs {pokemon.ivs.join("/")}{pokemon.cp > 0 && `, CP ${pokemon.cp}`}</span>
          {moves.length > 0 && <span className={`block ${small}`}>{moves.join(", ")}</span>}
          {marks.length > 0 && <span className="block text-xs text-gray-600 dark:text-gray-300">{marks.join(" | ")}</span>}
          {!slot && <span className="block text-xs">This calculator does not have this Pokémon yet.</span>}
          {unknownMoves.length > 0 && <span className="block text-xs text-amber-800 dark:text-amber-300">Not known here: {unknownMoves.map((move) => PoGoAPI.formatMoveName(move)).join(", ")}.{slot && (!slot.fastMove || !slot.chargedMove) && " Choose a move after the import."}</span>}
        </span>
        {place !== null && (
          <span aria-hidden className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-sm ${place ? "border-blue-700 bg-blue-700 text-white" : "border-gray-400"}`}>
            {place > 0 && place}
          </span>
        )}
      </button>
    </li>
  );
}
