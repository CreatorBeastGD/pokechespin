import type { Metadata } from "next";
import Together from "@/components/together/together";

const title = "Play a Max battle together | PokéChespin";
const description = "Play a Pokémon GO Max battle in real time with up to three friends. Empty seats are bots. No account needed.";

export const metadata: Metadata = { title, description, openGraph: { title, description, type: "website" } };

export default function TogetherPage() {
  return <Together />;
}
