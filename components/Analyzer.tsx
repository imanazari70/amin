"use client";
import { useState, type FormEvent } from "react";
import type { AreaReport } from "@/lib/area";

const kr = (n: number) => new Intl.NumberFormat("sv-SE").format(n) + " kr";
const num = (s: string) => Number(s.replace(/\D/g, "")) || undefined;

export default function Analyzer() {
  const [f, setF] = useState({ address: "", listing: "", sqm: "" });
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const [error, setError] = useState("");
  const [r, setR] = useState<AreaReport | null>(null);
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [lead, setLead] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(""); setState("loading");
    try {
    const res = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ address: f.address, listing: num(f.listing), sqm: num(f.sqm) }) });
    const data = await res.json();
    if (!res.ok) { setError(data.error); setState("idle"); return; }
    setR(data); setState("done");
    } catch { setError("Ingen anslutning. Kontrollera nätet och försök igen."); setState("idle"); }
  }

  async function onLead(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/lead", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, consent, address: r?.address }) });
    const data = await res.json();
    setLead(res.ok ? "Klart. Vi mejlar dig när hela rapporten är redo." : data.error);
  }

  return (
    <div className="analyzer">
      <form onSubmit={onSubmit} noValidate>
        <label htmlFor="addr">Gatuadress och ort</label>
        <input id="addr" required value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} placeholder="Hornsgatan 54, Stockholm" aria-describedby="addr-hint" autoComplete="street-address" />
        <small id="addr-hint" className="hint">Ange ort – samma gatunamn finns i flera kommuner.</small>
        <div className="pair">
          <div><label htmlFor="price">Utropspris</label><input id="price" inputMode="numeric" value={f.listing} onChange={(e) => setF({ ...f, listing: e.target.value })} placeholder="3 690 000" /></div>
          <div><label htmlFor="sqm">Boarea, kvm</label><input id="sqm" inputMode="numeric" value={f.sqm} onChange={(e) => setF({ ...f, sqm: e.target.value })} placeholder="62" /></div>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" disabled={state === "loading"}>{state === "loading" ? "Analyserar området…" : "Analysera bostaden"}</button>
      </form>

      {r && state === "done" && (
        <section className="result" aria-live="polite">
          <p className="addr">{r.address}{r.municipality && `, ${r.municipality} kommun`}</p>
          <div className="score">
            <div className="ring" style={{ ["--p" as string]: r.total }}><b>{r.total}</b></div>
            <p>Områdespoäng av 100, baserat på vad som finns inom gångavstånd.</p>
          </div>
          <ul className="bars">
            {r.categories.map((c) => (
              <li key={c.key} title={c.nearest ? `T.ex. ${c.nearest}` : undefined}>
                <span>{c.label}</span><i><em style={{ width: `${c.score}%` }} /></i><b>{c.count}</b>
              </li>
            ))}
          </ul>
          {r.price && (
            <p className={`verdict ${r.price.vsNationalPct > 30 ? "warn" : ""}`}>
              {kr(r.price.sqmPrice)}/kvm, {r.price.vsNationalPct >= 0 ? "+" : ""}{r.price.vsNationalPct} % mot rikssnittet för bostadsrätter.
            </p>
          )}
          {r.policeEvents.length > 0 && (
            <details className="police"><summary>Polisens senaste händelser i {r.municipality}</summary>
              <ul>{r.policeEvents.map((p, i) => <li key={i}><b>{p.date} {p.type}</b> {p.summary}</li>)}</ul>
            </details>
          )}
          <form className="lead" onSubmit={onLead}>
            <label htmlFor="email">Få hela rapporten med jämförbara slutpriser</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="namn@exempel.se" />
            <label className="check"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> Jag godkänner <a href="/integritetspolicy">integritetspolicyn</a></label>
            <button type="submit">Skicka rapporten till mig</button>
            {lead && <p role="status">{lead}</p>}
          </form>
          <p className="note">Källor: OpenStreetMap, Polisen, Svensk Mäklarstatistik. Ingen värdering.</p>
        </section>
      )}
    </div>
  );
}
