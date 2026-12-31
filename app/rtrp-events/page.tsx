"use client";
import { Card, CardHeader, CardContent, CardTitle } from "@/components/ui/card";
import React, { useEffect, useState } from "react";
import { PoGoAPI } from "../../lib/PoGoAPI";
import Navbar from "@/components/navbar";
import Image from "next/image";
import { EventData } from "../../lib/EventData";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { IS_POKEBATTLER_SITE } from "../../lib/site";

// Simbolo de flechita: →


export default function WhatsNewPage() {
    const [today, setToday] = useState<Date | null>(null);
    const [currentEvents, setCurrentEvents] = useState<any[]>([]);
    const [pastEvents, setPastEvents] = useState<any[]>([]);

    const [limitedRaidCompletions, setLimitedRaidCompletions] = useState<any[]>([]);
    const [englishText, setEnglishText] = useState<any>(null);

    const [dbCompletions, setDbCompletions] = useState<any>([]);

    const [allLoaded, setAllLoaded] = useState<boolean>(false);

    const [seeAllCurrentEvents, setSeeAllCurrentEvents] = useState<boolean>(false);
    const [seeAllPastEvents, setSeeAllPastEvents] = useState<boolean>(false);
    const [seeAllLimitedCompletions, setSeeAllLimitedCompletions] = useState<boolean>(false);

    function GetCompletionAmountForEvent(eventCode: string): number {
        const entry = dbCompletions.find((entry: any) => entry.challengeCode === eventCode);
        return entry ? entry.completions : 0;
    }

    function GetLegacyCompletionAmountForEvent(eventCode: string): number {
        const entry = dbCompletions.find((entry: any) => entry.challengeCode === eventCode);
        return entry ? entry.legacyCompletions ? entry.legacyCompletions : 0 : 0;
    }

    function IsEventCompleted(eventCode: string): boolean {
        const entryInStorage = limitedRaidCompletions.find((entry: any) => entry.eventCode === eventCode);
        return entryInStorage !== undefined;
    }

    useEffect(() => {
        setAllLoaded(false);
        
        const currentDate = new Date();
        setToday(currentDate);

        setCurrentEvents([]);
        setPastEvents([]);

        EventData.EventList().forEach((eventRef) => {
            const eventStartDate = EventData.EventRefDateStart(eventRef);
            const eventEndDate = EventData.EventRefDateLimit(eventRef);
            if (currentDate >= eventStartDate && currentDate <= eventEndDate) {
                setCurrentEvents((prev) => [...prev, EventData.EventRefText(eventRef)]);
            } else if (currentDate > eventEndDate) {
                setPastEvents((prev) => [...prev, EventData.EventRefText(eventRef)]);
            }
        });

        const fetchCompletions = async () => {
            try {
                const response = await fetch(`/api/challenge`, { cache: 'no-store' });
                const data = await response.json();
                setDbCompletions(data.entries);
            } catch (error) {
                console.error('Error fetching completions:', error);
            }
        };

        const fetchEnglishText = async () => {
            try {
                const allEnglishText = await PoGoAPI.getAllEnglishNamesPB();

                setEnglishText(allEnglishText);
            } catch (error) {
                console.error('Error fetching English text:', error);   
            }
        };

        fetchEnglishText();
        if (!IS_POKEBATTLER_SITE) fetchCompletions();

        setLimitedRaidCompletions(JSON.parse(localStorage.getItem("limitedChallengeCompletions") || "[]"));

        setTimeout(() => {
            setAllLoaded(true);
        }, 1000);
    }, []);

    const limitedRaidCompletionsSorted = [...limitedRaidCompletions].sort((a, b) => new Date(b.dateRecorded).getTime() - new Date(a.dateRecorded).getTime());
    const limitedRaidCompletionsToShow = seeAllLimitedCompletions ? limitedRaidCompletionsSorted : limitedRaidCompletionsSorted.slice(0, 5);
    
    const currentEventsToShow = seeAllCurrentEvents ? currentEvents : currentEvents.slice(0, 5);

    const pastEventsToShow = seeAllPastEvents ? pastEvents : pastEvents.slice(0, 5);

	return (
		<div className="flex flex-col flex-row items-center justify-center space-y-4">
			<div className="flex flex-row items-center justify-center space-x-4">
				<Image unoptimized src="https://i.imgur.com/aIGLQP3.png" alt="Favicon" className="inline-block mr-2 favicon" width={32} height={32} />
				<a href="/pokemon-go-damage-calculator">
                    <h1 className="mb-10 title">Realtime Raid Player Events</h1>
                </a>
				<Image unoptimized src="https://i.imgur.com/aIGLQP3.png" alt="Favicon" className="inline-block mr-2 favicon" width={32} height={32} />
			</div>
            <p className="linktext">
				Made by{" "}
				<a
					className="link"
					href="https://github.com/CreatorBeastGD"
				>
					CreatorBeastGD
				</a>
			</p>
            <Navbar/>
            <div className="flex flex-col items-center justify-center space-y-4 mt-4">
                <Card className="w-full max-w-4xl">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <h2 className="text-lg font-bold">Current Events</h2>
                        <Button size="sm" className="ml-4 h-full p-2" onClick={() => setSeeAllCurrentEvents(!seeAllCurrentEvents)}>
                            {seeAllCurrentEvents ? "Show 5" : "Show All"}
                        </Button>
                    </CardHeader>
                    <CardContent>
                        <p className="text-center text-sm text-stone-400">Accept the challenge and complete all current events!</p>
                    </CardContent>
                    <CardContent>
                        {currentEventsToShow.length > 0 ? (
                            <ul className="list-disc list-inside">
                                {currentEventsToShow.map((event, index) => 
                                {
                                    const silhouetteColor = EventData.EventRefBgColor(event[1])[0].startsWith("bg-white") ? "brightness(0%)" : "brightness(1000000000%)";
                                    
                                    return (    
                                    <Card key={index} className={"mb-4 flex relative flex-row relative p-4 " + EventData.EventRefBgColor(event[1])[0] + " rounded-lg " + EventData.EventRefBgColor(event[1])[1]}>
                                        <Badge variant="secondary" className={"absolute text-xs top-0 right-0 rounded-tr-lg rounded-bl-lg bg-black hover:bg-black px-1"}>
                                            {EventData.EventDifficulty(event[1])}⭐
                                        </Badge>
                                        <div className="z-10">
                                            {event[0]}
                                            {!IS_POKEBATTLER_SITE && <p className="text-sm">Completed by {GetCompletionAmountForEvent(event[1])} trainers</p>}
                                            <p className="text-xs">From {EventData.EventRefDateStart(event[1]).getDate()}/{EventData.EventRefDateStart(event[1]).getMonth() + 1}/{EventData.EventRefDateStart(event[1]).getFullYear()} to {EventData.EventRefDateLimit(event[1]).getDate()}/{EventData.EventRefDateLimit(event[1]).getMonth() + 1}/{EventData.EventRefDateLimit(event[1]).getFullYear()}</p>
                                        </div>

                                        {EventData.eventSprites(event[1]).length > 0 && (
                                        <div className="pointer-events-none isolate absolute inset-0 overflow-hidden">
                                            <img
                                                className="pointer-events-none absolute left-1 bottom-0 z-0 opacity-25 mask-substract"
                                                src={EventData.eventSprites(event[1])[0]}
                                                alt=""
                                                style={{ objectFit: 'contain', width: '90px', height: '100px', filter: silhouetteColor }}
                                            />
                                        </div>
                                    )}

                                            

                                        <div className="ml-auto">
                                            
                                            <a href={event[2]} className="underline text-blue-500 ml-10">
                                                <Button variant="secondary" size="sm" className="ml-4 h-full bg-black hover:bg-gray-700 text-white border border-4 border-gray-500 rounded-lg">
                                                <div className="flex flex-col items-center justify-center">
                                                    <p>
                                                        Play here!
                                                    </p>
                                                    {IsEventCompleted(event[1]) ? (
                                                        <p className="text-xs text-green-500">Completed</p>
                                                    ) : (
                                                        <p className="text-xs text-red-500">Not Completed</p>
                                                    )}
                                                </div>
                                            </Button>
                                            </a>
                                        </div>
                                    </Card>
                                )})}
                            </ul>
                        ) : (
                            <p>No current events.</p>
                        )}
                    </CardContent>
                </Card>
                <Card className="w-full max-w-4xl">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <h2 className="text-lg font-bold">Past Events</h2>
                        <Button size="sm" className="ml-4 h-full p-2" onClick={() => setSeeAllPastEvents(!seeAllPastEvents)}>
                            {seeAllPastEvents ? "Show 5" : "Show All"}
                        </Button>
                    </CardHeader>
                    <CardContent>
                        <p className="text-center text-sm text-stone-400">Practice your skills with past events.</p>
                    </CardContent>
                    <CardContent>
                        {pastEventsToShow.length > 0 ? (
                            <ul className="list-disc list-inside">
                                {pastEventsToShow.map((event, index) => 
                                {
                                    const silhouetteColor = EventData.EventRefBgColor(event[1])[0].startsWith("bg-white") ? "brightness(0%)" : "brightness(1000000000%)";
                                    return (
                                    <Card key={index} className={"mb-4 relative flex relative flex-row p-4 " + EventData.EventRefBgColor(event[1])[0] + " rounded-lg " + EventData.EventRefBgColor(event[1])[1]}>
                                        <Badge variant="secondary" className={"absolute text-xs top-0 right-0 rounded-tr-lg rounded-bl-lg bg-black hover:bg-black px-1"}>
                                                {EventData.EventDifficulty(event[1])}⭐
                                            </Badge>
                                        <div>
                                            {event[0]}
                                            {IS_POKEBATTLER_SITE ? null : event[1] === "darkrai-solo-raid" ? (
                                                <>
                                                    <p className="text-sm">Untracked</p>
                                                <p className="text-xs italic">Completions after deadline: {GetLegacyCompletionAmountForEvent(event[1])}</p>
                                                </>
                                                ) : (
                                                    <>
                                                        <p className="text-sm">Completed by {GetCompletionAmountForEvent(event[1])} trainers</p>
                                                        <p className="text-xs italic">Completions after deadline: {GetLegacyCompletionAmountForEvent(event[1])}</p>
                                                    </>
                                                )}
                                            <p className="text-xs">From {EventData.EventRefDateStart(event[1]).getDate()}/{EventData.EventRefDateStart(event[1]).getMonth() + 1}/{EventData.EventRefDateStart(event[1]).getFullYear()} to {EventData.EventRefDateLimit(event[1]).getDate()}/{EventData.EventRefDateLimit(event[1]).getMonth() + 1}/{EventData.EventRefDateLimit(event[1]).getFullYear()}</p>
                                        </div>

                                        {EventData.eventSprites(event[1]).length > 0 && (
                                        <div className="pointer-events-none isolate inset-0" >
                                            <div className="pointer-events-none" />
                                            <img
                                                className={"pointer-events-none absolute left-1 bottom-0  z-0 opacity-25"}
                                                src={EventData.eventSprites(event[1])[0]}
                                                alt={""}
                                                style={{ objectFit: 'scale-down', width: '100px', height: '100px', filter: silhouetteColor}}
                                            />
                                        </div> )}

                                        <div className="ml-auto">
                                            
                                            <a href={event[2]} className="underline text-blue-500 ml-10">
                                                <Button variant="secondary" size="sm" className="ml-4 h-full bg-black hover:bg-gray-700 text-white border border-4 border-gray-500 rounded-lg">
                                                    <div className="flex flex-col items-center justify-center">
                                                        <p>
                                                            Play here!
                                                        </p>
                                                        {IsEventCompleted(event[1]) ? (
                                                            <p className="text-xs text-green-500">Completed</p>
                                                        ) : (
                                                            <p className="text-xs text-red-500">Not Completed</p>
                                                        )}
                                                    </div>
                                                </Button>
                                            </a>
                                        </div>
                                    </Card>
                                    )
                                })}
                            </ul>
                        ) : (
                            <p>No past events.</p>
                        )}
                    </CardContent>
                </Card>

                    
                <Card className="w-full max-w-4xl">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <h2 className="text-lg font-bold">Limited Challenge Completions</h2>
                        <Button size="sm" className="ml-4 h-full p-2" onClick={() => setSeeAllLimitedCompletions(!seeAllLimitedCompletions)}>
                            {seeAllLimitedCompletions ? "Show Less" : "Show All"}
                        </Button>
                    </CardHeader>
                    <CardContent>
                        <p className="text-center text-sm text-stone-400 mb-4">Check all your limited challenge completions.</p>
                        {allLoaded &&limitedRaidCompletions.length === 0 ? (
                        <p className="text-center text-sm text-stone-400">No limited challenge completions recorded yet.</p>
                        ) : (
                        <div className="space-y-2">
                            {limitedRaidCompletions.map((completion, index) => (
                            <div key={index} className={"rounded-lg border border-border " + EventData.EventRefBgColor(completion.eventCode)[0] + " p-2 text-sm flex flex-col items-center"}>
                                <p className={"font-semibold italic " + EventData.EventRefBgColor(completion.eventCode)[1]}>{EventData.EventRefText(completion.eventCode)[0]}</p>
                                <p className={EventData.EventRefBgColor(completion.eventCode)[1]}>{englishText ? PoGoAPI.getPokemonNamePB(completion.raidPokemonId, englishText) : "Loading..."} ({PoGoAPI.formatWeatherName(completion.raidWeather)} / {completion.raidAdventureEffect == "none" ? "NAE" : completion.raidAdventureEffect}) - {PoGoAPI.formatMoveName(completion.raidFastMove)} / {PoGoAPI.formatMoveName(completion.raidCinematicMove)}</p>
                                <p className={"text-xs "+ EventData.EventRefBgColor(completion.eventCode)[2]}>{new Date(completion.dateRecorded).toLocaleString()}</p>
                                {EventData.EventRefOriginalContent(completion.eventCode)[0] ? 
                                    <p className={"text-xs "+ EventData.EventRefBgColor(completion.eventCode)[2]}>Original Team: {EventData.EventRefOriginalContent(completion.eventCode)[0]} - <a href={EventData.EventRefOriginalContent(completion.eventCode)[1]} target="_blank" rel="noopener noreferrer" className={EventData.EventRefBgColor(completion.eventCode)[3]+" hover:underline"}>Watch Video</a></p>
                                :
                                    <p className={"text-xs "+ EventData.EventRefBgColor(completion.eventCode)[2]}>Custom Team.</p>}
                                <p className={EventData.EventRefBgColor(completion.eventCode)[1]}>Play <a href={EventData.EventRefText(completion.eventCode)[2]} className={EventData.EventRefBgColor(completion.eventCode)[3]+" hover:underline"}>here</a>!</p>
                            </div>
                            ))}
                        </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}