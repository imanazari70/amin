import { NextRequest, NextResponse } from "next/server";
import { analyzeSchools } from "@/lib/property-analysis";
import { enforceRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  try {
    const rate = await enforceRateLimit(`analyze-schools:${ip}`, 30, 60);
    if (!rate.allowed) return NextResponse.json({ error: "För många skolsökningar. Försök igen om en minut." }, { status: 429 });
    const body = await request.json();
    const lat = Number(body.lat), lon = Number(body.lon);
    if (!Number.isFinite(lat) || lat < 54 || lat > 70 || !Number.isFinite(lon) || lon < 10 || lon > 25) return NextResponse.json({ error: "Ogiltiga koordinater för en svensk plats." }, { status: 400 });
    const result = await analyzeSchools(lat, lon);
    return NextResponse.json(result, { headers: { "Cache-Control": "private, max-age=300, stale-while-revalidate=3600" } });
  } catch {
    return NextResponse.json({ error: "Skolor och förskolor kunde inte hämtas." }, { status: 502 });
  }
}
