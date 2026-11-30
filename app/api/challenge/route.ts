import { NextResponse } from "next/server";
import Ranking from "../../../models/Ranking";
import { connectDB } from "../../../lib/mongodb";
import Challenge from "../../../models/Challenge";

export const runtime = 'nodejs';

export async function GET(
    request: Request
) {
    try {
        await connectDB();

        const url = new URL(request.url);
        // Calculate date from 2 weeks ago

        // Aggregate counts per pokemon within last 2 weeks
        const entries = await Challenge.find({}).sort({ createdAt: -1 });
        
        return NextResponse.json({ entries }, { status: 200 });
    } catch (error) {
        console.error("Error fetching rankings:", error);
        // Return detailed error in development, generic in production
        const errorMessage = process.env.NODE_ENV === 'development' 
            ? { error: "Internal Server Error", details: String(error) }
            : { error: "Internal Server Error" };
        return NextResponse.json(errorMessage, { status: 500 });
    }
}
