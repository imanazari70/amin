import { NextRequest, NextResponse } from "next/server";
import { getPoliceEvents } from "@/lib/property-analysis";
import { enforceRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  try {
    const rate = await enforceRateLimit(`analyze-police:${ip}`, 10, 60);
    if (!rate.allowed) return NextResponse.json({ error: "För många förfrågningar om polishändelser. Försök senare." }, { status: 429 });
    const body = await request.json();
    const municipality = String(body.municipality || "").trim();
    if (!municipality || municipality.length > 100) return NextResponse.json({ error: "Ogiltig kommun." }, { status: 400 });
    const result = await getPoliceEvents(municipality);
    return NextResponse.json(result, { headers: { "Cache-Control": "private, max-age=300, stale-while-revalidate=900" } });
  } catch {
    return NextResponse.json({ error: "Polisens händelser kunde inte hämtas." }, { status: 502 });
  }
}
