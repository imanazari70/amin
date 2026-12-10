"use client";

import { FormEvent, useState } from "react";
import styles from "./intelligence-report.module.css";

type DataStatus = "success" | "partial" | "no_data" | "unavailable" | "error";
type Section = { status: DataStatus; data: any; source: string[]; fetchedAt: string | null; geographicLevel?: string; period?: string; error?: string; note?: string };
type Report = { generatedAt: string; property: { address: string | null; municipality: string; coordinates: { lat: number; lon: number } }; quality: { availableSections: number; totalSections: number; noDataSections: number; status: string }; sections: Record<string, Section> };

const titles: Record<string, string> = {
  area: "Område (DeSO/RegSO)", market: "Marknad & pris", education: "Skolor & utbildning", safety: "Trygghet & säkerhet",
  environment: "Miljö & klimatrisker", mobility: "Kollektivtrafik & service",
  building: "Byggnad & energi", ownershipCosts: "Köpkostnader", brf: "BRF & föreningens ekonomi",
};
const descriptions: Record<string, string> = {
  area: "SCB · Officiella statistiska områdesgränser 2025. Adressens koordinat matchas mot DeSO och RegSO.",
  market: "SCB PxWebApi v2 · prisutveckling och transaktionsdata på rätt geografisk nivå.",
  education: "Skolverket · Kolada · OpenStreetMap. Skolornas lägen skiljs från kvalitetsindikatorer.",
  safety: "Brå:s publicerade statistik och Polisens händelser redovisas som två olika datatyper.",
  environment: "SGU · SMHI · MCF. Regionala kartlager skiljs från mätningar på fastigheten.",
  mobility: "Trafiklab · OpenStreetMap. Hållplatsläge skiljs från realtidsavgångar och restider.",
  building: "Boverket · radonunderlag. Energideklaration och radonmätning kräver verifierad byggnadskoppling.",
  ownershipCosts: "Pris per kvadratmeter och uppgifter som behövs för lagfart, pantbrev och drift.",
  brf: "Analys av årsredovisning, skuldsättning, räntor, avgifter och underhållsplan.",
};
const statusText: Record<DataStatus, string> = { success: "Data hämtad", partial: "Delvis tillgänglig", no_data: "Ingen data", unavailable: "Ej konfigurerad", error: "Fel vid hämtning" };

async function post<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Kunde inte hämta rapporten.");
  return result as T;
}

function renderValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
  return JSON.stringify(value, null, 2);
}

export default function IntelligenceReportPage() {
  const [address, setAddress] = useState("");
  const [price, setPrice] = useState("");
  const [area, setArea] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [report, setReport] = useState<Report | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setReport(null);
    try {
      const property = await post<any>("/api/analyze", { address, price: price || undefined, area: area || undefined });
      const result = await post<Report>("/api/analyze/intelligence", {
        lat: property.coordinates.lat, lon: property.coordinates.lon, municipality: property.municipality,
        address: property.address, askingPrice: price || undefined, areaSqm: area || undefined,
      });
      setReport(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Rapporten kunde inte hämtas.");
    } finally { setBusy(false); }
  }

  return <main className={styles.page}>
    <header className={styles.header}>
      <a className={styles.brand} href="/">BostadsKoll</a>
      <span className={styles.headerLabel}>PROPERTY INTELLIGENCE</span>
      <a className={styles.back} href="/">Till startsidan ↗</a>
    </header>
    <section className={styles.hero}>
      <p className={styles.eyebrow}>SVENSKA ÖPPNA DATA · FASTIGHETSANALYS</p>
      <h1>Se hela bilden innan du köper.</h1>
      <p className={styles.lead}>En samlad rapport om marknad, utbildning, trygghet, miljö, kommunikationer och byggnad. Varje datakälla redovisas separat med datum och geografisk upplösning.</p>
      <form className={styles.form} onSubmit={submit}>
        <label>Fastighetens adress i Sverige<input value={address} onChange={e => setAddress(e.target.value)} placeholder="Ex. Hånger Djursagård 1, Värnamo" minLength={5} maxLength={180} required /></label>
        <div className={styles.formGrid}>
          <label>Pris / utgångspris (SEK)<input type="number" min="1" value={price} onChange={e => setPrice(e.target.value)} placeholder="Valfritt" /></label>
          <label>Boyta (m²)<input type="number" min="1" value={area} onChange={e => setArea(e.target.value)} placeholder="Valfritt" /></label>
        </div>
        <button disabled={busy}>{busy ? "Analyserar datakällor…" : "Skapa fastighetsrapport →"}</button>
        {error && <p className={styles.error}>{error}</p>}
      </form>
    </section>
    {report && <section className={styles.report}>
      <div className={styles.reportHeader}>
        <div><p className={styles.eyebrow}>FASTIGHETSRAPPORT</p><h2>{report.property.address || address}</h2><p>{report.property.municipality} · Sverige · {report.property.coordinates.lat.toFixed(4)}, {report.property.coordinates.lon.toFixed(4)}</p></div>
        <div className={styles.quality}><strong>{report.quality.availableSections}/{report.quality.totalSections}</strong><span>avsnitt med data</span></div>
      </div>
      <div className={styles.disclaimer}>Datakvalitet: varje avsnitt visar källa, hämtningstid och geografisk nivå. Regional statistik är inte fastighetsmätning. Saknade data visas aldrig som noll.</div>
      <nav className={styles.nav}>{Object.keys(titles).map(key => <a key={key} href={`#${key}`}>{titles[key]}</a>)}</nav>
      <div className={styles.sections}>
        {Object.entries(titles).map(([key, title], index) => {
          const item = report.sections[key];
          if (!item) return null;
          return <article className={styles.card} id={key} key={key}>
            <div className={styles.cardTop}><div><span className={styles.index}>{String(index + 1).padStart(2, "0")}</span><h3>{title}</h3></div><span className={`${styles.status} ${styles[item.status]}`}>{statusText[item.status]}</span></div>
            <p className={styles.description}>{descriptions[key]}</p>
            {item.data !== null ? <pre className={styles.data}>{renderValue(item.data)}</pre> : <div className={styles.noData}>{item.error ? `Fel: ${item.error}` : item.note || "Ingen information tillgänglig för denna plats."}</div>}
            {item.note && item.data !== null && <p className={styles.note}>{item.note}</p>}
            <div className={styles.meta}><span>Geografisk nivå: {item.geographicLevel || "Ej angiven"}</span><span>Period: {item.period || "Ej angiven"}</span><span>Hämtad: {item.fetchedAt ? new Date(item.fetchedAt).toLocaleString("sv-SE") : "Inte hämtad"}</span></div>
            <div className={styles.sources}><strong>Källor</strong>{item.source.map(source => <a href={source} target="_blank" rel="noreferrer" key={source}>{source}</a>)}</div>
          </article>;
        })}
      </div>
      <p className={styles.generated}>Rapport skapad {new Date(report.generatedAt).toLocaleString("sv-SE")} · BostadsKoll</p>
    </section>}
    <footer className={styles.footer}>BostadsKoll · Beslutsunderlag baserat på tillgängliga öppna data. Inte en värdering, besiktning eller garanti för fastighetens skick.</footer>
  </main>;
}
