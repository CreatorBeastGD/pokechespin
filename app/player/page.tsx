import type { Metadata } from "next";
import PlayerClient from "./PlayerClient";
import { SITE_URL } from "../../lib/site";
import { createPlayerPreviewParams, formatPreviewName } from "../../lib/player-preview";

type PlayerPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({
  searchParams,
}: PlayerPageProps): Promise<Metadata> {
  const query = await searchParams;
  const getValue = (key: string) => {
    const value = query[key];
    return Array.isArray(value) ? value[0] ?? null : value ?? null;
  };
  const previewParams = createPlayerPreviewParams(getValue);
  const defenderName = formatPreviewName(previewParams.get("defender"), "a raid boss");
  const attackerCount = Array.from({ length: 6 }, (_, index) =>
    previewParams.get(`attacker${index + 1}`),
  ).filter(Boolean).length;
  const title = `Realtime Battle against ${defenderName} | PokéChespin`;
  const description = `Pokémon GO real-time raid simulation with ${attackerCount || 1} Pokémon against ${defenderName}.`;
  const imageUrl = new URL("/player/preview", SITE_URL);
  imageUrl.search = previewParams.toString();
  imageUrl.searchParams.set("preview", "mobile-v3");

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: [{ url: imageUrl.toString(), width: 1200, height: 675, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl.toString()],
    },
  };
}

export default function PlayerPage() {
  return <PlayerClient />;
}
