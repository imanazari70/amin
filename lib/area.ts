// Riktig områdesanalys från öppna källor: OpenStreetMap (Nominatim + Overpass) och Polisen.
const UA = `Bostadskoll/1.0 (${process.env.CONTACT_EMAIL ?? "hej@bostadskoll.se"})`;
// Källa: Svensk Mäklarstatistik, bostadsrätter hela Sverige, nov 2026.
export const NATIONAL_SQM_PRICE = 49044;

export type Category = { key: string; label: string; count: number; score: number; nearest?: string };
export type AreaReport = {
  address: string; municipality: string; lat: number; lon: number;
  categories: Category[]; total: number; policeEvents: { date: string; type: string; summary: string }[];
  price?: { sqmPrice: number; vsNationalPct: number };
};

const CATS = [
  { key: "transit", label: "Kollektivtrafik", target: 8, test: (t: Record<string, string>) => t.highway === "bus_stop" || /station|tram_stop|subway_entrance/.test(t.railway ?? "") },
  { key: "school", label: "Skolor & förskolor", target: 4, test: (t: Record<string, string>) => /school|kindergarten/.test(t.amenity ?? "") },
  { key: "shop", label: "Livsmedel", target: 4, test: (t: Record<string, string>) => /supermarket|convenience/.test(t.shop ?? "") },
  { key: "health", label: "Vård & apotek", target: 3, test: (t: Record<string, string>) => /clinic|doctors|pharmacy|hospital/.test(t.amenity ?? "") },
  { key: "park", label: "Parker & natur", target: 3, test: (t: Record<string, string>) => t.leisure === "park" || t.leisure === "nature_reserve" },
];

export async function geocode(q: string) {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=se&addressdetails=1&limit=1&q=${encodeURIComponent(q)}`;
  const r = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "sv" }, next: { revalidate: 604800 } });
  if (!r.ok) throw new Error("geocode");
  const [hit] = (await r.json()) as { lat: string; lon: string; display_name: string; address: Record<string, string> }[];
  if (!hit) return null;
  const a = hit.address;
  return { lat: +hit.lat, lon: +hit.lon, address: hit.display_name.split(",").slice(0, 3).join(","), municipality: (a.municipality ?? a.city ?? a.town ?? "").replace(/ kommun$/, "") };
}

async function nearby(lat: number, lon: number) {
  const q = `[out:json][timeout:20];(node(around:800,${lat},${lon})[highway=bus_stop];node(around:800,${lat},${lon})[railway];nwr(around:1000,${lat},${lon})[amenity~"school|kindergarten|clinic|doctors|pharmacy|hospital"];nwr(around:800,${lat},${lon})[shop~"supermarket|convenience"];nwr(around:1000,${lat},${lon})[leisure~"park|nature_reserve"];);out tags center;`;
  const r = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", body: "data=" + encodeURIComponent(q), headers: { "User-Agent": UA }, next: { revalidate: 604800 } });
  if (!r.ok) throw new Error("overpass");
  return ((await r.json()) as { elements: { tags?: Record<string, string> }[] }).elements;
}

async function police(municipality: string) {
  if (!municipality) return [];
  try {
    const r = await fetch(`https://polisen.se/api/events?locationname=${encodeURIComponent(municipality)}`, { headers: { "User-Agent": UA }, next: { revalidate: 3600 } });
    if (!r.ok) return [];
    const ev = (await r.json()) as { datetime: string; type: string; summary: string }[];
    return ev.slice(0, 5).map((e) => ({ date: e.datetime.slice(0, 10), type: e.type, summary: e.summary }));
  } catch { return []; }
}

export async function analyzeArea(query: string, listing?: number, sqm?: number): Promise<AreaReport | null> {
  const g = await geocode(query);
  if (!g) return null;
  const [els, policeEvents] = await Promise.all([nearby(g.lat, g.lon), police(g.municipality)]);
  const categories = CATS.map((c) => {
    const hits = els.filter((e) => e.tags && c.test(e.tags));
    const named = hits.find((h) => h.tags?.name)?.tags?.name;
    return { key: c.key, label: c.label, count: hits.length, score: Math.min(100, Math.round((hits.length / c.target) * 100)), nearest: named };
  });
  const total = Math.round(categories.reduce((s, c) => s + c.score, 0) / categories.length);
  const price = listing && sqm ? { sqmPrice: Math.round(listing / sqm), vsNationalPct: Math.round((listing / sqm / NATIONAL_SQM_PRICE - 1) * 100) } : undefined;
  return { ...g, categories, total, policeEvents, price };
}
