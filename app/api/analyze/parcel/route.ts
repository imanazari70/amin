import { NextRequest, NextResponse } from "next/server";
import { getParcelInfo } from "@/lib/property-analysis";
import { enforceRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  try {
    const rate = await enforceRateLimit(`analyze-parcel:${ip}`, 30, 60);
    if (!rate.allowed) return NextResponse.json({ error: "För många förfrågningar om fastighetsdata. Försök senare." }, { status: 429 });
    const body = await request.json();
    const parcelId = body.parcelId == null ? null : String(body.parcelId).trim();
    const parcelUrl = body.parcelUrl == null ? null : String(body.parcelUrl).trim();
    const fallbackLabel = String(body.fallbackLabel || "Fastigheten").slice(0, 180);
    if (parcelId && (parcelId.length > 160 || !/^[\w.-]+$/.test(parcelId))) return NextResponse.json({ error: "Ogiltigt fastighets-ID." }, { status: 400 });
    const result = await getParcelInfo(parcelId, parcelUrl, fallbackLabel);
    return NextResponse.json(result, { headers: { "Cache-Control": "private, max-age=300, stale-while-revalidate=3600" } });
  } catch {
    return NextResponse.json({ error: "Fastighetsdata kunde inte hämtas." }, { status: 502 });
  }
}
