import { NextResponse } from "next/server";
import { connectDB } from "../../../../lib/mongodb";
import Challenge from "../../../../models/Challenge";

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
            existingChallenge.completions += 1;
            await existingChallenge.save();
            return NextResponse.json({ message: "Challenge entry updated successfully" }, { status: 200 });
        } else {
            const newChallenge = new Challenge({ challengeCode, ...data });
            await newChallenge.save();
            return NextResponse.json({ message: "Challenge entry created successfully" }, { status: 201 });
        }
    } catch (error) {
        console.error("Error creating challenge:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}