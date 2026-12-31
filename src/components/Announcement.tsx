"use client"

import { PoGoAPI } from "../../lib/PoGoAPI";
import Image from "next/image";
import { PBPokemonData } from "./PokemonData";
import { useEffect, useState } from "react";
import { EventData } from "../../lib/EventData";
import { IS_POKEBATTLER_SITE } from "../../lib/site";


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

        if (!IS_POKEBATTLER_SITE) fetchCompletions();

        setAnnouncement(isActive);
    }, []);
    return (
        announcement && (
            <div className="mx-4 bg-gradient-to-r from-green-900 to-orange-800  p-4 rounded-lg mb-4 border border-orange-400 border-4 flex flex-row space-x-2">
                <div className="flex md:flex-row flex-col justify-center items-center">
                    <Image
                    unoptimized
                    className={"  mb-4 mt-4  "}
                    src={"https://static.pokebattler.com/assets/pokemon/256/pm/pm645.fTHERIAN.icon.png"}
                    alt={"Landorus Therian" + " | Pokémon GO Damage Calculator"}
                    width={80}
                    height={80}
                    style={{ objectFit: 'scale-down', width: '80px', height: '80px' }}
                />
                <Image
                    unoptimized
                    className={"  mb-4 mt-4  "}
                    src={"https://static.pokebattler.com/assets/pokemon/256/pm/pm652.fMEGA.s.icon.png"}
                    alt={"Landorus Therian" + " | Pokémon GO Damage Calculator"}
                    width={80}
                    height={80}
                    style={{ objectFit: 'scale-down', width: '80px', height: '80px' }}
                />
                </div>
                <div className="flex flex-col justify-center">
                    <h2 className="font-bold">Ready for a challenge?</h2>
                    <p className="text-sm">
                        Multiple events are available now! Including the PokéChespin's 2nd Anniversary Raid Challenge!
                    </p>
                    <p className="text-sm">
                        <a href={"/rtrp-events"} className="underline font-bold text-yellow-200">Click here</a> to check the events!
                    </p>
                    <p className="text-sm">
                        Winning this challenges will unlock badges below the Realtime Raid Player.
                    </p>
                    <p className="text-lg font-bold">
                        Happy new year!
                    </p>
                    
                </div>
            </div>
        )
    );
}