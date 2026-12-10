import { NextResponse } from "next/server";
import { limited } from "@/lib/ratelimit";

export async function POST(req: Request) {
  if (limited(req, 5)) return NextResponse.json({ error: "Försök igen om en minut." }, { status: 429 });
  const { email, address, consent } = (await req.json().catch(() => ({}))) as { email?: string; address?: string; consent?: boolean };
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ error: "Ange en giltig e-postadress." }, { status: 400 });
  if (!consent) return NextResponse.json({ error: "Godkänn att vi kontaktar dig." }, { status: 400 });
  const hook = process.env.LEAD_WEBHOOK_URL;
  if (hook) {
    const ok = await fetch(hook, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, address, at: new Date().toISOString() }) }).then((r) => r.ok).catch(() => false);
    if (!ok) return NextResponse.json({ error: "Det gick inte att spara. Försök igen." }, { status: 502 });
  }
  else console.log("LEAD", email, address);
  return NextResponse.json({ ok: true });
}
