import { NextResponse } from "next/server";
import { analyzeArea } from "@/lib/area";
import { limited } from "@/lib/ratelimit";

export async function POST(req: Request) {
  if (limited(req)) return NextResponse.json({ error: "För många sökningar. Vänta en minut och försök igen." }, { status: 429 });
  const body = (await req.json().catch(() => ({}))) as { address?: string; listing?: number; sqm?: number };
  const address = (body.address ?? "").trim().slice(0, 200);
  if (address.length < 4) return NextResponse.json({ error: "Skriv en gatuadress och ort." }, { status: 400 });
  try {
    const report = await analyzeArea(address, body.listing || undefined, body.sqm || undefined);
    if (!report) return NextResponse.json({ error: "Vi hittade inte adressen. Lägg till ort, t.ex. ”Hornsgatan 54, Stockholm”." }, { status: 404 });
    return NextResponse.json(report);
  } catch {
    return NextResponse.json({ error: "Kartdatan svarar inte just nu. Försök igen om en minut." }, { status: 503 });
  }
}
