/**
 * How much one address may do. Addresses are kept only here, in the memory of this server, as long as they are
 * needed for counting: not in logs, in Redis or in what others are sent.
 */
import type { IncomingMessage } from "node:http";
import { isIP } from "node:net";

/** One household: an IPv4 address, or the first half of an IPv6 address. Null when it is no address. */
export function household(text: string | undefined): string | null {
  const address = (text ?? "").trim().replace(/%.*$/, "");
  const kind = isIP(address);
  if (kind === 4) return address;
  if (kind !== 6) return null;
  // The last two groups can be written like an IPv4 address.
  const groups = (part: string) => (part ? part.split(":") : []).flatMap((group) => {
    if (!group.includes(".")) return [parseInt(group, 16)];
    const [a, b, c, d] = group.split(".").map(Number);
    return [a * 256 + b, c * 256 + d];
  });
  const [start, end] = address.split("::");
  const [first, last] = [groups(start), groups(end ?? "")];
  const all = [...first, ...Array(8 - first.length - last.length).fill(0), ...last];
  if (all.slice(0, 5).every((g) => g === 0) && all[5] === 0xffff) return [all[6] >> 8, all[6] & 255, all[7] >> 8, all[7] & 255].join(".");
  return `${all.slice(0, 4).map((g) => g.toString(16)).join(":")}::/64`;
}

/** `header`: where the proxy in front writes the address. A proxy that adds to a list writes at the end. */
export function addressOf(request: IncomingMessage, header: string): string {
  const value = header ? request.headers[header.toLowerCase()] : undefined;
  const told = household(String(value ?? "").split(",").at(-1));
  return told ?? household(request.socket.remoteAddress) ?? "unknown";
}

/** Codes of rooms that do not exist. The same one again is no guess: a room may have ended with many people in it. */
export class WrongCodes {
  private readonly tried = new Map<string, { codes: Set<string>; until: number }>();

  constructor(private readonly most: number, private readonly forMs: number) {}

  tooMany(address: string, now: number): boolean {
    const tried = this.tried.get(address);
    return tried !== undefined && tried.until > now && tried.codes.size >= this.most;
  }
  add(address: string, code: string, now: number): void {
    let tried = this.tried.get(address);
    if (!tried || tried.until <= now) this.tried.set(address, (tried = { codes: new Set(), until: now + this.forMs }));
    tried.codes.add(code);
  }
  forget(now: number): void {
    for (const [address, { until }] of this.tried) if (until <= now) this.tried.delete(address);
  }
}
