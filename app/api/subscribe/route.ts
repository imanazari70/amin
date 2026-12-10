import { NextRequest, NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  try {
    const rate = await enforceRateLimit(`subscribe:${ip}`, 5, 60);
    if (!rate.allowed) return NextResponse.json({ error: "För många försök. Vänta en minut och försök igen." }, { status: 429 });
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const consent = body.consent === true;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Ange en giltig e-postadress." }, { status: 400 });
    if (!consent) return NextResponse.json({ error: "Du måste godkänna att vi behandlar din e-postadress." }, { status: 400 });
    const webhook = process.env.LEAD_WEBHOOK_URL;
    if (!webhook) return NextResponse.json({ error: "E-postregistreringen är inte konfigurerad ännu. Försök igen senare." }, { status: 503 });

    const response = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        gdprConsent: true,
        consentTextVersion: "2026-12-10",
        consentedAt: new Date().toISOString(),
        source: "BostadsKoll"
      }),
      cache: "no-store"
    });
    if (!response.ok) return NextResponse.json({ error: "Det gick inte att spara din e-postadress. Försök igen senare." }, { status: 502 });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Anslutningen misslyckades. Kontrollera internet och försök igen." }, { status: 502 });
  }
}
