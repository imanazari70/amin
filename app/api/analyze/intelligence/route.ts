import { NextRequest, NextResponse } from "next/server";
import { getPropertyIntelligence } from "@/lib/intelligence";
import { enforceRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  try {
    const rate = await enforceRateLimit(`analyze-intelligence:${ip}`, 12, 60);
    if (!rate.allowed) return NextResponse.json({ error: "För många rapportförfrågningar. Försök igen om en minut." }, { status: 429 });
    const body = await request.json();
    const lat = Number(body.lat), lon = Number(body.lon);
    const municipality = String(body.municipality || "").trim();
    if (!Number.isFinite(lat) || lat < 54 || lat > 70 || !Number.isFinite(lon) || lon < 10 || lon > 25) return NextResponse.json({ error: "Ogiltiga koordinater för en svensk plats." }, { status: 400 });
    if (!municipality || municipality.length > 100) return NextResponse.json({ error: "Ogiltig kommun." }, { status: 400 });
    const askingPrice = body.askingPrice == null || body.askingPrice === "" ? undefined : Number(body.askingPrice);
    const areaSqm = body.areaSqm == null || body.areaSqm === "" ? undefined : Number(body.areaSqm);
    if ((askingPrice !== undefined && (!Number.isFinite(askingPrice) || askingPrice <= 0)) || (areaSqm !== undefined && (!Number.isFinite(areaSqm) || areaSqm <= 0))) return NextResponse.json({ error: "Pris och boyta måste vara positiva tal." }, { status: 400 });
    const report = await getPropertyIntelligence({ lat, lon, municipality, address: String(body.address || "").slice(0, 180), askingPrice, areaSqm });
    return NextResponse.json(report, { headers: { "Cache-Control": "private, max-age=300, stale-while-revalidate=900" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Den utökade rapporten kunde inte skapas." }, { status: 502 });
  }
}
