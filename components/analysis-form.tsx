"use client";

import { FormEvent, useRef, useState } from "react";
import { ArrowRight, Link2, MapPin, Sparkles, LoaderCircle, Mail, CheckCircle2, GraduationCap, ShieldAlert, Info, ExternalLink, RefreshCw, Building2, Map, Store, Bus, HeartPulse, Trees, Dumbbell } from "lucide-react";

type Place = { name: string; category: string; distanceMeters: number; lat: number; lon: number };
type Property = {
  address: string; municipality: string; coordinates: { lat: number; lon: number }; radiusMeters: number;
  parcelId: string | null; parcelUrl: string | null; addressSource: string;
  pricePerSqm: number | null; nationalBenchmark: number | null; differencePercent: number | null;
  benchmarkSource: string; benchmarkNote: string;
};
type Amenities = {
  amenities: Record<string, { count: number; score: number; nearest: Place | null }>;
  overallAmenityScore: number | null; amenitiesStatus: "available" | "unavailable";
  nearbyPlaces: Place[]; source: string; warning?: string;
};
type Schools = { schools: Place[]; status: "available" | "unavailable"; source: string; warning?: string };
type Police = { events: Array<{ id: string | number; name: string; type: string; summary: string; datetime: string; url?: string }>; status: "available" | "empty" | "unavailable"; source: string; warning?: string };
type Parcel = { parcel: { id: string; label: string; url: string; facts: Array<{ label: string; value: string }> } | null; status: "available" | "not_found" | "unavailable" | "not_applicable"; source: string; warning?: string };
type LoadStatus = "idle" | "loading" | "success" | "empty" | "error";
type SectionState = { schools: LoadStatus; amenities: LoadStatus; police: LoadStatus; parcel: LoadStatus };

const categoryLabels: Record<string, string> = {
  transport: "Kollektivtrafik", school: "Skolor & förskolor", shop: "Butiker", health: "Vård & apotek", park: "Parker & grönområden", recreation: "Idrott & fritid"
};
const categoryIcons: Record<string, typeof Bus> = { transport: Bus, school: GraduationCap, shop: Store, health: HeartPulse, park: Trees, recreation: Dumbbell };
const money = (value: number) => new Intl.NumberFormat("sv-SE").format(value);
const distanceLabel = (distance: number) => distance >= 1000 ? `${(distance / 1000).toFixed(1).replace(".", ",")} km` : `${distance} m`;
function SkeletonBlock({ className = "" }: { className?: string }) { return <div className={`skeleton ${className}`} aria-hidden="true" />; }
function SectionSkeleton({ rows = 3 }: { rows?: number }) { return <div className="section-skeleton" aria-label="Hämtar data"><SkeletonBlock className="skeleton-line"/>{Array.from({ length: rows }).map((_, i) => <div className="skeleton-row" key={i}><SkeletonBlock className="skeleton-icon"/><div><SkeletonBlock className="skeleton-line"/><SkeletonBlock className="skeleton-line short"/></div><SkeletonBlock className="skeleton-value"/></div>)}</div>; }
function StatusPill({ status }: { status: LoadStatus }) {
  const label = status === "loading" ? "Hämtar data" : status === "success" ? "Uppdaterad" : status === "empty" ? "Inga träffar" : status === "error" ? "Kunde inte hämtas" : "Väntar";
  return <span className={`data-chip status-${status}`}>{status === "loading" && <LoaderCircle size={12} className="spin"/>}{label}</span>;
}
function LoadingReport() {
  const cards = ["Adress & pris", "Skolor & service", "Trygghet & polishändelser", "Fastighetsinformation"];
  return <section className="loading-report" aria-label="Adressanalysen laddas" aria-live="polite">
    <div className="loading-report-head"><div><span className="kicker">BOSTADSKOLL RAPPORT</span><h3>Hittar bostaden</h3><p>Vi verifierar adressen och hämtar grundläggande fastighetsinformation.</p></div><span className="loading-pulse"><LoaderCircle className="spin" size={17}/> Hämtar adress</span></div>
    <div className="loading-grid">{cards.map((name, i) => <div className="loading-card" key={name}><div className="loading-card-title"><SkeletonBlock className="skeleton-icon"/><span>{name}</span></div><SkeletonBlock className="skeleton-value"/><SkeletonBlock className="skeleton-line"/><SkeletonBlock className="skeleton-line short"/><div className="skeleton-foot">{i === 0 ? "Söker adress och koordinater" : "Förbereder separat datakälla"}</div></div>)}</div>
  </section>;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Kunde inte hämta data.");
  return data as T;
}

export default function AnalysisForm() {
  const [address, setAddress] = useState("");
  const [price, setPrice] = useState("");
  const [area, setArea] = useState("");
  const [listingUrl, setListingUrl] = useState("");
  const [property, setProperty] = useState<Property | null>(null);
  const [schoolsData, setSchoolsData] = useState<Schools | null>(null);
  const [amenities, setAmenities] = useState< Amenities | null>(null);
  const [police, setPolice] = useState<Police | null>(null);
  const [parcel, setParcel] = useState<Parcel | null>(null);
  const [sections, setSections] = useState<SectionState>({ schools: "idle", amenities: "idle", police: "idle", parcel: "idle" });
  const [sectionErrors, setSectionErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestSequence = useRef(0);

  function updateSection(key: keyof SectionState, status: LoadStatus, message?: string) {
    setSections(current => ({ ...current, [key]: status }));
    if (message) setSectionErrors(current => ({ ...current, [key]: message }));
    else setSectionErrors(current => { const next = { ...current }; delete next[key]; return next; });
  }

  async function retrySection(key: keyof SectionState) {
    if (!property) return;
    const requestId = requestSequence.current;
    updateSection(key, "loading");
    try {
      if (key === "schools") {
        const data = await postJson<Schools>("/api/analyze/schools", property.coordinates);
        if (requestId !== requestSequence.current) return;
        setSchoolsData(data);
        updateSection(key, data.status === "unavailable" ? "error" : data.schools.length ? "success" : "empty", data.warning);
      } else if (key === "amenities") {
        const data = await postJson<Amenities>("/api/analyze/amenities", property.coordinates);
        if (requestId !== requestSequence.current) return;
        setAmenities(data);
        updateSection(key, data.amenitiesStatus === "available" ? (data.nearbyPlaces.length ? "success" : "empty") : "error", data.warning);
      } else if (key === "police") {
        const data = await postJson<Police>("/api/analyze/police", { municipality: property.municipality });
        if (requestId !== requestSequence.current) return;
        setPolice(data);
        updateSection(key, data.status === "unavailable" ? "error" : data.status === "empty" ? "empty" : "success", data.warning);
      } else {
        const data = await postJson<Parcel>("/api/analyze/parcel", { parcelId: property.parcelId, parcelUrl: property.parcelUrl, fallbackLabel: property.address });
        if (requestId !== requestSequence.current) return;
        setParcel(data);
        updateSection(key, data.status === "available" ? "success" : data.status === "not_applicable" || data.status === "not_found" ? "empty" : "error", data.warning);
      }
    } catch (err) {
      if (requestId !== requestSequence.current) return;
      updateSection(key, "error", err instanceof Error ? err.message : "Kunde inte hämta data.");
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const requestId = ++requestSequence.current;
    setLoading(true); setError(""); setProperty(null); setSchoolsData(null); setAmenities(null); setPolice(null); setParcel(null);
    setSectionErrors({}); setSections({ schools: "idle", amenities: "idle", police: "idle", parcel: "idle" });
    try {
      const base = await postJson<Property>("/api/analyze", { address, price: price || undefined, area: area || undefined });
      if (requestId !== requestSequence.current) return;
      setProperty(base);
      setLoading(false);

      // Every report domain has its own request and state. A slow or failed provider
      // cannot block the other cards from rendering their results.
      updateSection("schools", "loading");
      updateSection("amenities", "loading");
      updateSection("police", "loading");
      updateSection("parcel", "loading");

      void postJson<Schools>("/api/analyze/schools", base.coordinates)
        .then(data => { if (requestId !== requestSequence.current) return; setSchoolsData(data); updateSection("schools", data.status === "unavailable" ? "error" : data.schools.length ? "success" : "empty", data.warning); })
        .catch(err => { if (requestId === requestSequence.current) updateSection("schools", "error", err instanceof Error ? err.message : "Skoldata kunde inte hämtas."); });

      void postJson<Amenities>("/api/analyze/amenities", base.coordinates)
        .then(data => { if (requestId !== requestSequence.current) return; setAmenities(data); updateSection("amenities", data.amenitiesStatus === "available" ? (data.nearbyPlaces.length ? "success" : "empty") : "error", data.warning); })
        .catch(err => { if (requestId === requestSequence.current) updateSection("amenities", "error", err instanceof Error ? err.message : "Kartdata kunde inte hämtas."); });

      void postJson<Police>("/api/analyze/police", { municipality: base.municipality })
        .then(data => { if (requestId !== requestSequence.current) return; setPolice(data); updateSection("police", data.status === "unavailable" ? "error" : data.status === "empty" ? "empty" : "success", data.warning); })
        .catch(err => { if (requestId === requestSequence.current) updateSection("police", "error", err instanceof Error ? err.message : "Polisdata kunde inte hämtas."); });

      void postJson<Parcel>("/api/analyze/parcel", { parcelId: base.parcelId, parcelUrl: base.parcelUrl, fallbackLabel: base.address })
        .then(data => { if (requestId !== requestSequence.current) return; setParcel(data); updateSection("parcel", data.status === "available" ? "success" : data.status === "not_applicable" || data.status === "not_found" ? "empty" : "error", data.warning); })
        .catch(err => { if (requestId === requestSequence.current) updateSection("parcel", "error", err instanceof Error ? err.message : "Fastighetsdata kunde inte hämtas."); });
    } catch (err) {
      if (requestId !== requestSequence.current) return;
      setError(err instanceof Error ? err.message : "Något gick fel. Kontrollera din internetanslutning.");
      setLoading(false);
    }
  }

  const mapUrl = property ? `https://www.openstreetmap.org/export/embed.html?bbox=${property.coordinates.lon-0.018}%2C${property.coordinates.lat-0.012}%2C${property.coordinates.lon+0.018}%2C${property.coordinates.lat+0.012}&layer=mapnik&marker=${property.coordinates.lat}%2C${property.coordinates.lon}` : "";
  const allPlaces = amenities?.nearbyPlaces || [];
  const schools = schoolsData?.schools || [];

  return <div>
    <form onSubmit={handleSubmit}>
      <div className="demo-example-row"><span>Vill du testa med ett verkligt objekt?</span><button type="button" className="demo-example-button" onClick={() => { requestSequence.current += 1; setAddress("Hånger Djursagård 1, Hånger, Värnamo kommun"); setPrice("1550000"); setArea("120"); setListingUrl("https://www.hemnet.se/salda/villa-6rum-hanger-varnamo-kommun-hanger-djursagard-1-2188958383647390033"); setProperty(null); setSchoolsData(null); setAmenities(null); setPolice(null); setParcel(null); setLoading(false); setSections({ schools: "idle", amenities: "idle", police: "idle", parcel: "idle" }); setError(""); }}>Fyll testexemplet Hånger</button></div>
      <label className="field-label" htmlFor="property-address">Bostadens adress i Sverige</label>
      <div className="input-wrap"><MapPin size={18} color="#819087"/><input id="property-address" value={address} onChange={e => setAddress(e.target.value)} placeholder="Ex. Hånger Djursagård 1, Värnamo" minLength={5} maxLength={180} required/></div>
      <label className="field-label" htmlFor="listing-url">Länk till bostadsannons (valfritt)</label>
      <div className="input-wrap"><Link2 size={17} color="#819087"/><input id="listing-url" type="url" value={listingUrl} onChange={e => setListingUrl(e.target.value)} placeholder="https://www.hemnet.se/..."/></div>
      <p className="form-note">Annonslänken sparas som referens. Pris och boyta fylls i separat eftersom Hemnet saknar ett öppet, kostnadsfritt annons-API.</p>
      <div className="form-grid">
        <div><label className="field-label" htmlFor="asking-price">Pris / slutpris (kr, valfritt)</label><input className="plain-input" id="asking-price" type="number" min="1" step="1000" placeholder="1 550 000" value={price} onChange={e => setPrice(e.target.value)}/></div>
        <div><label className="field-label" htmlFor="area">Boyta (m², valfritt)</label><input className="plain-input" id="area" type="number" min="1" max="10000" step="0.5" placeholder="120" value={area} onChange={e => setArea(e.target.value)}/></div>
      </div>
      <button className="btn btn-dark form-submit" type="submit" disabled={loading}>{loading ? <><LoaderCircle size={16} className="spin"/> Hittar adressen…</> : <><Sparkles size={16}/> Analysera bostad <ArrowRight size={16}/></>}</button>
      <p className="form-note">Efter adressökningen hämtas skolor, närservice, polishändelser och fastighetsuppgifter i separata API-anrop. Varje avsnitt uppdateras oberoende.</p>
    </form>
    {error && <div className="notice error-notice" role="alert">{error}</div>}
    {loading && <LoadingReport/>}
    {property && <div className="analysis-results" aria-live="polite">
      <div className="result-heading"><div><span className="kicker">DIN ANALYS</span><h3>{property.address.split(",").slice(0, 2).join(",")}</h3><p>{property.municipality} · Radie 1 000 m</p></div><span className="result-score">{amenities?.overallAmenityScore ?? "—"}<small>{amenities?.overallAmenityScore === null || amenities?.overallAmenityScore === undefined ? "Inväntar data" : "/100"}</small></span></div>
      <div className="result-price"><div><small>Pris per kvadratmeter</small><strong>{property.pricePerSqm !== null ? `${money(property.pricePerSqm)} kr/m²` : "Ej angivet"}</strong></div><div><small>Nationell referens</small><strong>{property.nationalBenchmark ? `${money(property.nationalBenchmark)} kr/m²` : "Ej konfigurerad"}</strong></div></div>
      {property.differencePercent !== null && <p className={property.differencePercent > 0 ? "price-diff higher" : "price-diff lower"}>{property.differencePercent > 0 ? "+" : ""}{property.differencePercent}% jämfört med referensen</p>}
      <p className="source-note">{property.benchmarkNote}</p>
      <nav className="report-nav" aria-label="Rapportens avsnitt"><a href="#report-overview">Översikt</a><a href="#report-schools">Skolor</a><a href="#report-safety">Trygghet</a><a href="#report-services">Service</a><a href="#report-map">Karta</a></nav>

      <section className="report-section" id="report-overview"><div className="report-section-head"><div><span className="kicker">01 · ÖVERSIKT</span><h4>Snabböversikt av området</h4></div><StatusPill status={sections.amenities}/></div>
        <div className="insight-grid"><div className="insight-tile"><small>Skolor inom 5 km</small><strong>{sections.schools === "loading" || sections.schools === "idle" ? "—" : schools.length}</strong><span>Registrerade platser</span></div><div className="insight-tile"><small>Händelser från Polisen</small><strong>{sections.police === "loading" || sections.police === "idle" ? "—" : police?.events.length ?? 0}</strong><span>Kommunnivå · API-svar</span></div><div className="insight-tile"><small>Servicepunkter inom 5 km</small><strong>{sections.amenities === "loading" || sections.amenities === "idle" ? "—" : allPlaces.length}</strong><span>OpenStreetMap</span></div><div className="insight-tile"><small>Områdesindex</small><strong>{amenities?.overallAmenityScore == null ? "—" : `${amenities.overallAmenityScore}/100`}</strong><span>{amenities?.overallAmenityScore == null ? "Inväntar tillräckliga data" : "Kartobjekt inom 1 km"}</span></div></div>
      </section>

      <section className="report-section" id="report-schools"><div className="report-section-head"><div><span className="kicker">02 · UTBILDNING</span><h4><GraduationCap size={18}/> Skolor & förskolor</h4><p>Registrerade skolor och förskolor nära adressen.</p></div><StatusPill status={sections.schools}/></div>
        {sections.schools === "loading" || sections.schools === "idle" ? <SectionSkeleton rows={3}/> : sections.schools === "error" ? <div className="data-state"><Info size={17}/><span>{sectionErrors.schools || "Skoldata kunde inte hämtas. Inga antal uppskattas."} <button type="button" className="section-retry" onClick={() => void retrySection("schools")}><RefreshCw size={13}/> Försök igen</button></span></div> : schools.length ? <div className="nearby-list">{schools.slice(0, 12).map((place, i) => <div className="nearby-row" key={`${place.name}-${i}`}><span><strong>{place.name}</strong><small>{place.distanceMeters <= 1000 ? "Inom 1 km" : "Utanför 1 km"} · Skola / förskola</small></span><b>{distanceLabel(place.distanceMeters)}</b></div>)}</div> : <div className="data-state"><Info size={17}/><span>Inga skolor eller förskolor är registrerade i OpenStreetMap inom 5 km. Det betyder inte att skolor saknas i verkligheten. Kontrollera även kommunens officiella register.</span></div>}
        <p className="source-note">Källa: {schoolsData?.source || "Inväntar svar"}. För att bedöma utbildningskvalitet och resultat behövs separata officiella data från Skolverket och kommunen. Kartobjekt visar endast läge och avstånd.</p>
      </section>

      <section className="report-section" id="report-safety"><div className="report-section-head"><div><span className="kicker">03 · TRYGGHET</span><h4><ShieldAlert size={18}/> Trygghet & polishändelser</h4><p>Senaste publicerade polishändelser på kommunnivå.</p></div><StatusPill status={sections.police}/></div>
        {sections.police === "loading" || sections.police === "idle" ? <SectionSkeleton rows={3}/> : sections.police === "error" ? <div className="data-state"><Info size={17}/><span>{sectionErrors.police || "Polisens händelser kunde inte hämtas just nu."} <button type="button" className="section-retry" onClick={() => void retrySection("police")}><RefreshCw size={13}/> Försök igen</button></span></div> : police?.events.length ? <div className="event-list">{police.events.slice(0, 12).map(event => <div className="event-item" key={event.id}><strong>{event.type}</strong><span>{event.name}</span><small>{event.datetime}</small>{event.summary && <p>{event.summary}</p>}{event.url && <a className="event-source" href={event.url} target="_blank" rel="noreferrer">Visa hos Polisen <ExternalLink size={12}/></a>}</div>)}</div> : <div className="data-state"><Info size={17}/><span>Inga händelser returnerades i aktuellt API-svar. Det betyder inte att brott eller händelser saknas.</span></div>}
        <div className="safety-note"><strong>Viktig databegränsning:</strong> Polisens API visar publicerade händelser, inte fullständig brottsstatistik. Händelserna kan inte knytas till exakt adress eller radie på 1 km. Statistik från Brå behöver anslutas separat.</div>
      </section>

      <section className="report-section" id="report-services"><div className="report-section-head"><div><span className="kicker">04 · NÄRSERVICE</span><h4>Service inom 1 km</h4><p>Antal registrerade objekt inom 1 km. Närmaste alternativ söks inom 5 km.</p></div><StatusPill status={sections.amenities}/></div>
        {sections.amenities === "loading" || sections.amenities === "idle" ? <SectionSkeleton rows={4}/> : sections.amenities === "error" ? <div className="empty-note">{sectionErrors.amenities || "Kartdata kunde inte hämtas. Inga antal eller poäng visas."} <button type="button" className="section-retry" onClick={() => void retrySection("amenities")}><RefreshCw size={13}/> Försök igen</button></div> : <div className="amenity-grid">{(Object.entries(amenities?.amenities || {}) as Array<[string, Amenities["amenities"][string]]>).map(([key, item]) => { const Icon = categoryIcons[key] || MapPin; return <div className="amenity-item" key={key}><span><Icon size={16}/> {categoryLabels[key] || key}</span><strong>{item.count}</strong><small>{item.nearest ? `Närmast: ${item.nearest.name} · ${distanceLabel(item.nearest.distanceMeters)}` : "Inget objekt registrerat i kartkällan"}</small></div>; })}</div>}
      </section>

      <section className="report-section"><div className="report-section-head"><div><span className="kicker">05 · NÄROMRÅDE</span><h4>Närmaste platser inom 5 km</h4></div><StatusPill status={sections.amenities}/></div>
        {sections.amenities === "loading" || sections.amenities === "idle" ? <SectionSkeleton rows={5}/> : sections.amenities === "error" ? <p className="empty-note">{sectionErrors.amenities || "Platserna kunde inte hämtas."}</p> : allPlaces.length ? <div className="nearby-list">{allPlaces.slice(0, 24).map((place, i) => <div className="nearby-row" key={`${place.name}-${i}`}><span><strong>{place.name}</strong><small>{categoryLabels[place.category] || place.category}</small></span><b>{distanceLabel(place.distanceMeters)}</b></div>)}</div> : <p className="empty-note">Inga relevanta platser är registrerade i OpenStreetMap inom 5 km. Kontrollera även kommunens egna kartor och verksamhetsregister.</p>}
      </section>

      <section className="report-section" id="report-map"><div className="report-section-head"><div><span className="kicker">06 · FASTIGHET & KARTA</span><h4><Building2 size={18}/> Karta och fastighetsinformation</h4></div><StatusPill status={sections.parcel}/></div>
        <div className="analysis-map"><iframe title="Karta över bostaden" src={mapUrl} loading="lazy" referrerPolicy="no-referrer"/></div>
        {sections.parcel === "loading" || sections.parcel === "idle" ? <SectionSkeleton rows={2}/> : sections.parcel === "error" ? <div className="data-state"><Info size={17}/><span>{sectionErrors.parcel || "Fastighetsdata kunde inte hämtas."} <button type="button" className="section-retry" onClick={() => void retrySection("parcel")}><RefreshCw size={13}/> Försök igen</button></span></div> : parcel?.parcel ? <div className="parcel-panel"><h4>{parcel.parcel.label}</h4>{parcel.parcel.facts.length > 0 && <div className="insight-grid">{parcel.parcel.facts.map((fact, i) => <div className="insight-tile" key={`${fact.label}-${i}`}><small>{fact.label}</small><strong>{fact.value}</strong></div>)}</div>}<a href={parcel.parcel.url} target="_blank" rel="noreferrer">Visa fastigheten och gränser på Tomtkarta <ArrowRight size={13}/></a><p className="source-note">© Lantmäteriet, Fastighetsindelning (CC BY 4.0), via Tomtkarta. Inte ett officiellt registerutdrag.</p></div> : <div className="data-state"><Info size={17}/><span>Ingen fastighetsreferens följde med adressökningen. Kartpositionen är ändå tillgänglig.</span></div>}
      </section>

      <section className="report-section"><div className="report-section-head"><div><span className="kicker">07 · TRANSPARENS</span><h4>Datakällor & kvalitet</h4></div></div><div className="source-links"><strong>Datakällor</strong><a href="https://tomtkarta.se/utvecklare" target="_blank" rel="noreferrer">Tomtkarta / Lantmäteriet</a><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a><a href="https://polisen.se/om-polisen/om-webbplatsen/oppna-data/api-over-polisens-handelser/" target="_blank" rel="noreferrer">Polismyndigheten</a>{listingUrl && <a href={listingUrl} target="_blank" rel="noreferrer">Annonslänk</a>}</div>
        <p className="source-note">Adresskälla: {property.addressSource}. Närservice: {amenities?.source || "Inväntar svar"}. Skolor: {schoolsData?.source || "Inväntar svar"}. Polis: {police?.source || "Inväntar svar"}. Fastighet: {parcel?.source || "Inväntar svar"}.</p>
        <p className="source-note">Rapporten visar endast data som faktiskt hämtats. Avsaknad av registrering ska inte tolkas som att en tjänst, skola eller risk saknas.</p>
      </section>
    </div>}
  </div>;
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
