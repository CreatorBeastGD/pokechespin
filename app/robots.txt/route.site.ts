/**
 * Only on pokechespin.pokebattler.com. Every page answers "noindex, nofollow"; a search engine has
 * to be able to read a page to see that, so nothing is disallowed here.
 */
export const dynamic = "force-static";

export function GET() {
  return new Response("User-Agent: *\nAllow: /\n", { headers: { "Content-Type": "text/plain" } });
}
