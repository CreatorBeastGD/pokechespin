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

export const readGameData = () => read<GameData>("game-data.json.gz");
export const writeGameData = (data: GameData) => write("game-data.json.gz", data);

const answerFile = (corpus: string, name: string) => `answers/${corpus}/${name}.json.gz`;
export const readAnswer = (corpus: string, name: string): StoredAnswer | null =>
  existsSync(at(answerFile(corpus, name))) ? read<StoredAnswer>(answerFile(corpus, name)) : null;
export function writeAnswer(corpus: string, name: string, stored: StoredAnswer): void {
  mkdirSync(at(`answers/${corpus}/`), { recursive: true });
  write(answerFile(corpus, name), stored);
}
