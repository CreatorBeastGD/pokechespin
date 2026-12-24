import { NextResponse } from "next/server";
import { connectDB } from "../../../../lib/mongodb";
import Challenge from "../../../../models/Challenge";
import { EventData } from "../../../../lib/EventData";

export async function GET(
    request: Request, 
    { params }: { params: Promise<{ challengeCode: string }> }
) {
    try {
        await connectDB();
        const { challengeCode } = await params;
        const url = new URL(request.url);

        const entry = await Challenge.find({ challengeCode });
        return NextResponse.json({ entry }, { status: 200 });
    } catch (error) {
        console.error("Error fetching rankings:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

export async function POST(
    request: Request, 
    { params }: { params: Promise<{ challengeCode: string }> }
) {
    try {
        await connectDB();
        const { challengeCode } = await params;
        const data = await request.json();
        const existingChallenge = await Challenge.findOne({ challengeCode });
        if (existingChallenge) {
            // Check if the current date is after the event reference date limit
            let eventDateLimit = EventData.EventRefDateLimit(challengeCode);
            if (new Date() > eventDateLimit) {
                existingChallenge.legacyCompletions += 1;
            } else {
                existingChallenge.completions += 1;
            }
            await existingChallenge.save();
            return NextResponse.json({ message: "Challenge entry updated successfully" }, { status: 200 });
        } else {
            const newChallenge = new Challenge({ challengeCode, ...data, completions: 0, legacyCompletions: 0 });
            let eventDateLimit = EventData.EventRefDateLimit(challengeCode);
            if (new Date() > eventDateLimit) {
                newChallenge.legacyCompletions = 1;
                newChallenge.completions = 0; // Set completions to 0 for legacy entries
            } else {
                newChallenge.completions = 1;
                newChallenge.legacyCompletions = 0; // Set legacyCompletions to 0 for current entries
            }
            await newChallenge.save();
            return NextResponse.json({ message: "Challenge entry created successfully" }, { status: 201 });
        }
    } catch (error) {
        console.error("Error creating challenge:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}