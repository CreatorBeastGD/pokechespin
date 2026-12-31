"use client"

import { PoGoAPI } from "../../lib/PoGoAPI";
import Image from "next/image";
import { PBPokemonData } from "./PokemonData";
import { useEffect, useState } from "react";
import { EventData } from "../../lib/EventData";


export function Announcement()
{
    const currentChallenge = "landorus-t-solo-raid-1"; // The challenge code for the Mega Metagross Solo Raid
    const [announcement, setAnnouncement] = useState<boolean>(false);
    const [completions, setCompletions] = useState<number>(0);
    const promoLink = EventData.EventRefText(currentChallenge)[2]; // Get the promo link from the EventRefText function

    useEffect(() => {
        const currentDate = new Date();

        let isActive = true;
        if (currentDate > EventData.EventRefDateLimit(currentChallenge)) {
            isActive = false; // Don't render the announcement if the current date is after November 15, 2026
        }

        async function fetchCompletions() {
            try {
                const response = await fetch(`/api/challenge/${currentChallenge}`);
                if (response.ok) {
                    const data = await response.json();
                    if (data.entry && data.entry.length > 0) {
                        setCompletions(data.entry[0].completions);
                    } else {
                        setCompletions(0);
                    }
                } else {
                    console.error("Failed to fetch completions");
                }
            } catch (error) {
                console.error("Error fetching completions:", error);
            }
        }

        fetchCompletions();

        setAnnouncement(isActive);
    }, []);
    return (
        announcement && (
            <div className="mx-4 bg-orange-900  p-4 rounded-lg mb-4 border border-gray-400 border-4 flex flex-row space-x-2">
                <Image
                    unoptimized
                    className={"  mb-4 mt-4  "}
                    src={"https://static.pokebattler.com/assets/pokemon/256/pm/pm645.fTHERIAN.icon.png"}
                    alt={"Landorus Therian" + " | Pokémon GO Damage Calculator"}
                    width={80}
                    height={80}
                    style={{ objectFit: 'scale-down', width: '80px', height: '80px' }}
                />
                <div className="flex flex-col justify-center">
                    <h2 className="font-bold">Ready to face Landorus Therian?</h2>
                    <p className="text-sm">
                        Defeat Landorus Therian in a Solo Raid using the Realtime Raid Player!
                    </p>
                    <p className="text-sm">
                        <a href={promoLink} className="underline font-bold text-yellow-200">Click here</a> to accept the challenge!
                    </p>
                    <p className="text-sm">
                        Winning with this team will unlock the <span className="font-bold">{EventData.EventRefText(currentChallenge)[0]}</span> badge below the Realtime Raid Player.
                    </p>
                    <p className="text-lg font-bold">
                        Completed by {completions} trainer{completions !== 1 ? 's' : ''} so far!
                    </p>
                    
                </div>
            </div>
        )
    );
}