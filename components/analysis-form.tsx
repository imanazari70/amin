"use client";

import { FormEvent, useState } from "react";
import { ArrowRight, Link2, MapPin, Sparkles, LoaderCircle, Mail, CheckCircle2 } from "lucide-react";

type Analysis = {
  address: string; municipality: string; coordinates: { lat: number; lon: number }; radiusMeters: number;
  amenities: Record<string, { count: number; score: number; nearest: { name: string; distanceMeters: number; lat: number; lon: number } | null }>;
  overallAmenityScore: number | null; amenitiesStatus: "available" | "unavailable"; nearbyPlaces: Array<{ name: string; category: string; distanceMeters: number; lat: number; lon: number }>;
  policeEvents: Array<{ id: string | number; name: string; type: string; summary: string; datetime: string; url?: string }>;
  pricePerSqm: number | null; nationalBenchmark: number | null; differencePercent: number | null; benchmarkSource: string;
  benchmarkNote: string; parcel: { id: string; label: string; url: string; facts: Array<{ label: string; value: string }> } | null;
  sources: Record<string, string>; warnings: string[];
};
const categoryLabels: Record<string, string> = {
  transport: "Kollektivtrafik", school: "Skolor & förskolor", shop: "Butiker", health: "Vård & apotek", park: "Parker & grönområden", recreation: "Idrott & fritid"
};
const money = (value: number) => new Intl.NumberFormat("sv-SE").format(value);

export default function AnalysisForm() {
  const [address, setAddress] = useState("");
  const [price, setPrice] = useState("");
  const [area, setArea] = useState("");
  const [listingUrl, setListingUrl] = useState("");
  const [result, setResult] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setLoading(true); setError(""); setResult(null);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address, price: price || undefined, area: area || undefined })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Analysen kunde inte genomföras.");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Något gick fel. Kontrollera din internetanslutning.");
    } finally { setLoading(false); }
  }
  const mapUrl = result ? `https://www.openstreetmap.org/export/embed.html?bbox=${result.coordinates.lon-0.018}%2C${result.coordinates.lat-0.012}%2C${result.coordinates.lon+0.018}%2C${result.coordinates.lat+0.012}&layer=mapnik&marker=${result.coordinates.lat}%2C${result.coordinates.lon}` : "";

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <div className="demo-example-row"><span>Vill du testa med ett verkligt objekt?</span><button type="button" className="demo-example-button" onClick={() => { setAddress("Hånger Djursagård 1, Hånger, Värnamo kommun"); setPrice("1550000"); setArea("120"); setListingUrl("https://www.hemnet.se/salda/villa-6rum-hanger-varnamo-kommun-hanger-djursagard-1-2188958383647390033"); setResult(null); setError(""); }}>Fyll testexemplet Hånger</button></div>
        <label className="field-label" htmlFor="property-address">Bostadens adress i Sverige</label>
        <div className="input-wrap">
          <MapPin size={18} color="#819087" />
          <input id="property-address" value={address} onChange={e => setAddress(e.target.value)} placeholder="Ex. Hånger Djursagård 1, Värnamo" minLength={5} maxLength={180} required />
        </div>
        <label className="field-label" htmlFor="listing-url">Länk till bostadsannons (valfritt)</label>
        <div className="input-wrap"><Link2 size={17} color="#819087"/><input id="listing-url" type="url" value={listingUrl} onChange={e => setListingUrl(e.target.value)} placeholder="https://www.hemnet.se/..." /></div>
        <p className="form-note">Annonslänken sparas som referens. Pris och boyta fylls i separat eftersom Hemnet saknar ett öppet, kostnadsfritt annons-API.</p>
        <div className="form-grid">
          <div><label className="field-label" htmlFor="asking-price">Pris / slutpris (kr, valfritt)</label><input className="plain-input" id="asking-price" type="number" min="1" step="1000" placeholder="1 550 000" value={price} onChange={e => setPrice(e.target.value)} /></div>
          <div><label className="field-label" htmlFor="area">Boyta (m², valfritt)</label><input className="plain-input" id="area" type="number" min="1" max="10000" step="0.5" placeholder="120" value={area} onChange={e => setArea(e.target.value)} /></div>
        </div>
        <button className="btn btn-dark form-submit" type="submit" disabled={loading}>
          {loading ? <><LoaderCircle size={16} className="spin"/> Analyserar adressen…</> : <><Sparkles size={16}/> Analysera bostad <ArrowRight size={16}/></>}
        </button>
        <p className="form-note">Vi söker först i svensk fastighets- och adressdata via Tomtkarta och använder Nominatim som reserv. Närservice räknas inom 1 km och närmaste registrerade alternativ söks inom 5 km.</p>
      </form>
      {error && <div className="notice error-notice" role="alert">{error}</div>}
      {result && (
        <div className="analysis-results" aria-live="polite">
          <div className="result-heading"><div><span className="kicker">DIN ANALYS</span><h3>{result.address.split(",").slice(0, 2).join(",")}</h3><p>{result.municipality} · Radie {result.radiusMeters} m</p></div><span className="result-score">{result.overallAmenityScore === null ? "—" : result.overallAmenityScore}<small>{result.overallAmenityScore === null ? "Data saknas" : "/100"}</small></span></div>
          {result.pricePerSqm !== null ? <><div className="result-price"><div><small>Pris per kvadratmeter</small><strong>{money(result.pricePerSqm)} kr/m²</strong></div><div><small>Nationell referens</small><strong>{result.nationalBenchmark ? `${money(result.nationalBenchmark)} kr/m²` : "Ej konfigurerad"}</strong></div></div>{result.differencePercent !== null && <p className={result.differencePercent > 0 ? "price-diff higher" : "price-diff lower"}>{result.differencePercent > 0 ? "+" : ""}{result.differencePercent}% jämfört med referensen</p>}</> : <p className="empty-note">Ange pris och boyta för att beräkna pris per m². Ingen prisuppskattning har hittats automatiskt.</p>}
          <p className="source-note">{result.benchmarkNote}</p>
          {result.parcel && <div className="parcel-panel"><h4>Fastighetsinformation</h4><p><strong>{result.parcel.label}</strong></p><a href={result.parcel.url} target="_blank" rel="noreferrer">Visa fastigheten och gränser på Tomtkarta <ArrowRight size={13}/></a><p className="source-note">© Lantmäteriet, Fastighetsindelning (CC BY 4.0), via Tomtkarta. Inte ett officiellt registerutdrag.</p></div>}
          <h4>Områdeskarta</h4><div className="analysis-map"><iframe title="Karta över bostaden" src={mapUrl} loading="lazy" referrerPolicy="no-referrer"/></div>
          <h4>Service inom 1 km</h4>
          <p className="source-note">Antal objekt inom 1 km. Närmaste alternativ söks separat inom 5 km, vilket är särskilt viktigt på landsbygden.</p>
          {result.amenitiesStatus === "unavailable" ? <p className="empty-note">Kartdatat kunde inte hämtas just nu. Vi visar därför inga antal eller poäng – det betyder inte att service saknas.</p> : <div className="amenity-grid">
            {Object.entries(result.amenities).map(([key, item]) => <div className="amenity-item" key={key}><span>{categoryLabels[key] || key}</span><strong>{item.count}</strong><small>{item.nearest ? (item.nearest.distanceMeters <= 1000 ? `${item.nearest.name} · ${item.nearest.distanceMeters} m` : `Närmast: ${item.nearest.name} · ${(item.nearest.distanceMeters / 1000).toFixed(1).replace(".", ",")} km (utanför 1 km)`) : "Inget objekt registrerat i kartkällan"}</small></div>)}
          </div>}
          <h4>Närmaste platser inom 5 km</h4>
          {result.nearbyPlaces.length ? <div className="nearby-list">{result.nearbyPlaces.slice(0, 20).map((place, i) => <div className="nearby-row" key={`${place.name}-${i}`}><span><strong>{place.name}</strong><small>{categoryLabels[place.category] || place.category}</small></span><b>{place.distanceMeters >= 1000 ? `${(place.distanceMeters / 1000).toFixed(1).replace(".", ",")} km` : `${place.distanceMeters} m`}</b></div>)}</div> : <p className="empty-note">{result.amenitiesStatus === "unavailable" ? "Platserna kunde inte hämtas på grund av ett fel i karttjänsten." : "Inga relevanta platser är registrerade i OpenStreetMap inom 5 km. Kontrollera även kommunens egna kartor och verksamhetsregister."}</p>}
          <h4>Senaste händelser i kommunen</h4>
          <p className="source-note">Uppgifterna kommer från Polismyndigheten och avser kommunen, inte den exakta adressen.</p>
          {result.policeEvents.length ? <div className="event-list">{result.policeEvents.slice(0, 5).map(event => <div className="event-item" key={event.id}><strong>{event.type}</strong><span>{event.name}</span><small>{event.datetime}</small>{event.summary && <p>{event.summary}</p>}</div>)}</div> : <p className="empty-note">Inga händelser finns i det aktuella API-svaret eller datan kunde inte hämtas.</p>}
          {result.warnings.length > 0 && <div className="notice"><strong>Databegränsningar</strong>{result.warnings.map((w, i) => <p key={i}>{w}</p>)}</div>}
          <div className="source-links"><strong>Datakällor</strong><a href="https://tomtkarta.se/utvecklare" target="_blank" rel="noreferrer">Tomtkarta / Lantmäteriet</a><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a><a href="https://polisen.se/om-polisen/om-webbplatsen/oppna-data/api-over-polisens-handelser/" target="_blank" rel="noreferrer">Polismyndigheten</a>{listingUrl && <a href={listingUrl} target="_blank" rel="noreferrer">Annonslänk</a>}</div>
        </div>
      )}
    </div>
  );
}

export function EmailSignup() {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMessage(""); setSuccess(false);
    try {
      const response = await fetch("/api/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, consent }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Registreringen misslyckades.");
      setSuccess(true); setMessage("Tack! Din e-postadress har registrerats."); setEmail(""); setConsent(false);
    } catch (err) { setMessage(err instanceof Error ? err.message : "Anslutningen misslyckades."); }
    finally { setBusy(false); }
  }
  return <form className="signup-form" onSubmit={submit}>
    <label className="field-label" htmlFor="signup-email">Din e-postadress</label>
    <div className="input-wrap"><Mail size={17} color="#819087"/><input id="signup-email" type="email" autoComplete="email" placeholder="namn@exempel.se" value={email} onChange={e => setEmail(e.target.value)} required /></div>
    <label className="consent-row"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} required/><span>Jag samtycker till att BostadsKoll behandlar min e-postadress för att skicka produktnyheter och information. Jag kan när som helst återkalla mitt samtycke. Läs vår <a href="/integritetspolicy">integritetspolicy</a>.</span></label>
    <button className="btn btn-dark" disabled={busy || !consent}>{busy ? "Skickar…" : "Håll mig uppdaterad"}</button>
    {message && <p className={success ? "signup-success" : "signup-error"} role="status">{success && <CheckCircle2 size={15}/>} {message}</p>}
  </form>;
}
