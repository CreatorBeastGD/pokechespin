/** Plays the addresses it is given, one after the other (run.ts, `inParallel`). */
import { parentPort, workerData } from "node:worker_threads";
import { firstVisit } from "./pages";
import { workOn } from "./run";
import { readGameData, type Case } from "./store";

firstVisit();
const data = readGameData(workerData.corpus);
parentPort!.on("message", async (job: { index: number; c: Case } | null) => {
  if (!job) return parentPort!.close();
  parentPort!.postMessage({ index: job.index, result: await workOn(workerData.task, workerData.corpus, job.c, data) });
});
