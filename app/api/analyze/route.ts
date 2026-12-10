import { NextRequest, NextResponse } from "next/server";
import { calculatePrice, geocodeProperty } from "@/lib/property-analysis";
import { enforceRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  try {
    const rate = await enforceRateLimit(`analyze-base:${ip}`, 20, 60);
    if (!rate.allowed) return NextResponse.json({ error: "Du har nått gränsen på 20 analyser per minut. Vänta en stund och försök igen." }, { status: 429 });
    const body = await request.json();
    const address = String(body.address || "").trim();
    const price = body.price === undefined || body.price === null || body.price === "" ? undefined : Number(body.price);
    const area = body.area === undefined || body.area === null || body.area === "" ? undefined : Number(body.area);
    if (address.length < 5 || address.length > 180) return NextResponse.json({ error: "Ange en giltig svensk adress." }, { status: 400 });
    if ((price !== undefined && (!Number.isFinite(price) || price <= 0 || price > 1_000_000_000)) || (area !== undefined && (!Number.isFinite(area) || area <= 0 || area > 10_000))) return NextResponse.json({ error: "Ange ett giltigt pris och en giltig boyta." }, { status: 400 });
    if ((price === undefined) !== (area === undefined)) return NextResponse.json({ error: "Ange både pris och boyta för att beräkna kvadratmeterpris." }, { status: 400 });

    const property = await geocodeProperty(address);
    const priceAnalysis = calculatePrice(price, area);
    return NextResponse.json({
      ...property,
      radiusMeters: 1000,
      ...priceAnalysis,
      benchmarkNote: priceAnalysis.benchmarkNote,
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Något gick fel. Försök igen.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
