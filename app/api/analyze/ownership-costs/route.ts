import { NextRequest, NextResponse } from "next/server";
import { getPropertyIntelligence } from "@/lib/intelligence";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const lat = Number(body.lat), lon = Number(body.lon);
    const municipality = String(body.municipality || "").trim();
    if (!Number.isFinite(lat) || lat < 54 || lat > 70 || !Number.isFinite(lon) || lon < 10 || lon > 25) {
      return NextResponse.json({ error: "Ogiltiga koordinater för en svensk plats." }, { status: 400 });
    }
    if (!municipality || municipality.length > 100) return NextResponse.json({ error: "Ogiltig kommun." }, { status: 400 });
    const report = await getPropertyIntelligence({
      lat, lon, municipality, address: String(body.address || "").slice(0, 180),
      askingPrice: body.askingPrice == null ? undefined : Number(body.askingPrice),
      areaSqm: body.areaSqm == null ? undefined : Number(body.areaSqm),
    });
    return NextResponse.json(report.sections["ownershipCosts"], { headers: { "Cache-Control": "private, max-age=300, stale-while-revalidate=900" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Rapportavsnittet kunde inte hämtas." }, { status: 502 });
  }
}
