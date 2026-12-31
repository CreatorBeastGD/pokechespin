/**
 * What is different on pokechespin.pokebattler.com, the trial fork. Without the build setting
 * NEXT_PUBLIC_SITE_VARIANT=pokebattler everything here is off and the site is PokéChespin as it was.
 */
export const IS_POKEBATTLER_SITE = process.env.NEXT_PUBLIC_SITE_VARIANT === "pokebattler";

/** The site this one is a fork of. Search engines are sent there. */
export const ORIGINAL_SITE = "https://pokechespin.net";

/** Where this build is served. */
export const SITE_URL = IS_POKEBATTLER_SITE
  ? process.env.NEXT_PUBLIC_SITE_URL || "https://pokechespin.pokebattler.com"
  : ORIGINAL_SITE;

/** A link to the original site opens on this one, so that nobody leaves the fork by accident. */
export function onThisSite(url: string): string {
  if (!IS_POKEBATTLER_SITE) return url;
  const origin = typeof window === "undefined" ? SITE_URL : window.location.origin;
  return url.replace(/^https:\/\/(pokechespin\.net|pokemongo-damage-calculator\.vercel\.app)(?=[/?#]|$)/, origin);
}
