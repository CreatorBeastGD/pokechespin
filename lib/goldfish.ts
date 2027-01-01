/**
 * Hand-drawn Pokémon by CaptGoldfish, a setting of the menu. Pokebattler serves them; most raid attackers and bosses
 * have one, the others and all shiny Pokémon keep the usual picture.
 */
const FOLDER = "https://static.pokebattler.com/CaptGoldfish/art/256/";
const SHADOW = "_SHADOW_FORM";

type Pictures = Record<string, { base: string; shiny: string; drawing?: string }>;
type Drawings = Record<string, { base?: string; goldfish?: boolean }>;

export const wantsGoldfish = () => typeof window !== "undefined" && localStorage.getItem("goldfishArt") === "true";

/** The list of pictures with the drawings in it. A Shadow Pokémon without its own drawing takes the usual one. */
export function withDrawings(pictures: Pictures, drawings: Drawings): Pictures {
  const fileOf = (id: string) => (drawings[id]?.goldfish && drawings[id].base) || undefined;
  return Object.fromEntries(
    Object.entries(pictures).map(([id, picture]) => {
      const file = fileOf(id) ?? (id.endsWith(SHADOW) ? fileOf(id.slice(0, -SHADOW.length)) : undefined);
      return [id, file ? { ...picture, drawing: FOLDER + file } : picture];
    }),
  );
}

/** Adds the drawings when the visitor wants them. Without an answer the usual pictures stay. */
export async function addGoldfish(pictures: Pictures): Promise<Pictures> {
  if (!wantsGoldfish()) return pictures;
  try {
    const response = await fetch("/api/pokemonImagesGoldfish", { signal: AbortSignal.timeout(5_000) });
    return withDrawings(pictures, (await response.json()).pokemon);
  } catch (error) {
    console.warn("No hand-drawn pictures:", error);
    return pictures;
  }
}
