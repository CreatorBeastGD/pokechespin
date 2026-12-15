import type { Metadata } from "next";
import DynamaxPlayerClient from "./DynamaxPlayerClient";

export const metadata: Metadata = {
  title: "Real-time Max Battle | PokéChespin",
  description: "Play a real-time Pokémon GO Max Battle simulation.",
};

export default function DynamaxPlayerPage() {
  return <DynamaxPlayerClient />;
}
