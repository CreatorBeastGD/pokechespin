/** What is stored for the comparison: the addresses, the game data they need and the server's answers. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import type { ServerResult } from "../mapping";
import type { GameData } from "./pages";

const at = (name: string) => new URL(name, import.meta.url);
const read = <T>(name: string): T => JSON.parse(gunzipSync(readFileSync(at(name))).toString("utf8"));
const write = (name: string, value: unknown) => writeFileSync(at(name), gzipSync(JSON.stringify(value), { level: 9 }));

export type Case = { name: string; address: string };
/** `request` is what was sent. When the mapping sends something else today, the answer is out of date. */
export type StoredAnswer = { recorded: string; host: string; request: unknown; answer: ServerResult };

export function cases(corpus: string): Case[] {
  return readFileSync(at(`${corpus}.tsv`), "utf8").trim().split("\n").map((line) => {
    const [name, address] = line.split("\t");
    return { name, address };
  });
}

/** Each list of addresses has its own file, so that recording one does not empty the others. */
const gameDataFile = (corpus: string) => (corpus === "raid-one-team" ? "game-data.json.gz" : `game-data-${corpus}.json.gz`);
export const readGameData = (corpus: string) => read<GameData>(gameDataFile(corpus));
export const writeGameData = (corpus: string, data: GameData) => write(gameDataFile(corpus), data);

const answerFile = (corpus: string, name: string) => `answers/${corpus}/${name}.json.gz`;
export const readAnswer = (corpus: string, name: string): StoredAnswer | null =>
  existsSync(at(answerFile(corpus, name))) ? read<StoredAnswer>(answerFile(corpus, name)) : null;
export function writeAnswer(corpus: string, name: string, stored: StoredAnswer): void {
  mkdirSync(at(`answers/${corpus}/`), { recursive: true });
  write(answerFile(corpus, name), stored);
}
