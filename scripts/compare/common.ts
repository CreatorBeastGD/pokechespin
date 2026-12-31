import { PoGoAPI } from "../../lib/PoGoAPI";

/** Our own runs of a random simulation; their average is compared. */
const RUNS = Number(process.env.RUNS ?? 10);

export const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
export const pct = (value: number) => `${value > 0 ? "+" : ""}${(value * 100).toFixed(1)} %`;
export const row = (cells: (string | number)[]) => `| ${cells.join(" | ")} |`;

export async function ownRuns<T>(run: () => Promise<T>): Promise<T[]> {
  const log = console.log;
  console.log = () => {};
  try {
    const results: T[] = [];
    for (let i = 0; i < RUNS; i++) results.push(await run());
    return results;
  } finally {
    console.log = log;
  }
}

export type GameData = {
  pokemonList: any[];
  moveList: any[];
  types: any[];
  pokemon: (id: string) => any;
  move: (id: string) => any;
};

export async function loadGameData(): Promise<GameData> {
  const [pokemonList, moveList, types] = await Promise.all([PoGoAPI.getAllPokemonPB(), PoGoAPI.getAllMovesPB(), PoGoAPI.getTypes()]);
  return {
    pokemonList,
    moveList,
    types,
    pokemon: (id) => {
      const found = PoGoAPI.getPokemonPBByID(id, pokemonList)[0];
      if (!found) throw new Error(`No Pokémon ${id}`);
      return found;
    },
    move: (id) => {
      const found = PoGoAPI.getMovePBByID(id, moveList);
      if (!found?.moveId) throw new Error(`No move ${id}`);
      return found;
    },
  };
}
