/** GET /metrics for Prometheus. Only numbers of the whole server: nothing about rooms, people or addresses. */
import { monitorEventLoopDelay } from "node:perf_hooks";

const RESOLUTION_MS = 10;
const EVERY_MS = 30_000;

/** How long other work had to wait for its turn: the 99th percentile of the last 30 to 60 seconds. */
export class LoopDelay {
  private readonly histogram = monitorEventLoopDelay({ resolution: RESOLUTION_MS });
  private before = 0;
  private readonly timer = setInterval(() => {
    this.before = this.now();
    this.histogram.reset();
  }, EVERY_MS).unref();

  constructor() {
    this.histogram.enable();
  }
  private now = () => Math.max(0, this.histogram.percentile(99) / 1e9 - RESOLUTION_MS / 1000) || 0;
  get p99Seconds(): number {
    return Math.max(this.before, this.now());
  }
  stop(): void {
    clearInterval(this.timer);
    this.histogram.disable();
  }
}

type Metric = [name: string, type: "gauge" | "counter", help: string, value: number | Record<string, number> | null];

/** A record has one series for each reason; null leaves the metric out. */
export const prometheus = (metrics: Metric[]): string => metrics.flatMap(([name, type, help, value]) => {
  if (value === null) return [];
  const full = `room_server_${name}`;
  const lines = typeof value === "number" ? [`${full} ${value}`] : Object.entries(value).map(([reason, n]) => `${full}{reason="${reason}"} ${n}`);
  return [`# HELP ${full} ${help}`, `# TYPE ${full} ${type}`, ...lines];
}).join("\n") + "\n";
