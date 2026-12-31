/** Only on pokechespin.pokebattler.com: the server runs and can answer. It asks nobody else. */
export const dynamic = "force-dynamic";

export function GET() {
  return new Response("ok\n", { headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" } });
}
