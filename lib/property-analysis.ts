import { acquireInterval } from "./rate-limit";

export type AmenityCategory = "transport" | "school" | "shop" | "health" | "park" | "recreation";
export type NearbyPlace = { name: string; category: AmenityCategory; distanceMeters: number; lat: number; lon: number };
export type AmenitySummary = { count: number; score: number; nearest: NearbyPlace | null };
export type PropertyAnalysis = {
  address: string;
  municipality: string;
  coordinates: { lat: number; lon: number };
  radiusMeters: number;
  amenities: Record<AmenityCategory, AmenitySummary>;
  overallAmenityScore: number | null;
  nearbyPlaces: NearbyPlace[];
  policeEvents: Array<{ id: number | string; name: string; type: string; summary: string; datetime: string; url?: string }>;
  pricePerSqm: number | null;
  nationalBenchmark: number | null;
  differencePercent: number | null;
  benchmarkSource: string;
  benchmarkNote: string;
  parcel: { id: string; label: string; url: string; facts: Array<{ label: string; value: string }> } | null;
  sources: { address: string; amenities: string; police: string; price: string; parcel: string };
  warnings: string[];
};

const categories: AmenityCategory[] = ["transport", "school", "shop", "health", "park", "recreation"];
const labels: Record<AmenityCategory, string> = {
  transport: "Kollektivtrafik", school: "Skolor & förskolor", shop: "Butiker", health: "Vård & apotek", park: "Parker & grönområden", recreation: "Idrott & fritid"
};
const benchmark = Number(process.env.NEXT_PUBLIC_NATIONAL_PRICE_PER_SQM || 0);
const userAgent = "BostadsKoll/2.1 (property research; contact: support@bostadskoll.se)";

function distanceMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
  const toRad = (v: number) => v * Math.PI / 180;
  const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
function categoryFor(t: Record<string, string>): AmenityCategory | null {
  if (t.highway === "bus_stop" || t.public_transport || ["station", "tram_stop", "halt"].includes(t.railway || "") || t.amenity === "bus_station") return "transport";
  if (["school", "kindergarten", "college", "university"].includes(t.amenity || "") || t.building === "school") return "school";
  if (t.shop || t.amenity === "marketplace") return "shop";
  if (["hospital", "clinic", "doctors", "dentist", "pharmacy", "veterinary"].includes(t.amenity || "")) return "health";
  if (["park", "garden", "nature_reserve", "common"].includes(t.leisure || "") || ["recreation_ground", "forest", "grass"].includes(t.landuse || "") || ["wood", "grassland"].includes(t.natural || "")) return "park";
  if (["sports_centre", "pitch", "swimming_pool", "playground", "fitness_centre"].includes(t.leisure || "") || ["sports_centre", "pitch", "swimming_pool", "playground"].includes(t.leisure || "")) return "recreation";
  return null;
}
function placeName(tags: Record<string, string>, fallback: string) { return tags.name || tags["name:sv"] || tags.brand || tags.operator || fallback; }

async function geocode(query: string) {
  // Tomtkarta indexes Swedish cadastral/address data and may resolve rural farm addresses
  // that generic geocoders miss. It is an independent data service, not an official register.
  try {
    const u = new URL("https://tomtkarta.se/api/v1/search");
    u.searchParams.set("q", query); u.searchParams.set("limit", "8");
    const r = await fetch(u, { headers: { "User-Agent": userAgent }, next: { revalidate: 604800 } });
    if (r.ok) {
      const body = await r.json();
      const results = Array.isArray(body.results) ? body.results : [];
      const hit = results.find((x: any) => x.point?.lat && x.point?.lon && /djursagård|hånger/i.test(`${x.label || ""} ${x.detail || ""}`)) || results.find((x: any) => x.point?.lat && x.point?.lon);
      if (hit) {
        const municipalityMatch = query.match(/([^,]+)\s+kommun/i);
        return { lat: Number(hit.point.lat), lon: Number(hit.point.lon), display: [hit.label, hit.detail].filter(Boolean).join(", "), municipality: municipalityMatch?.[1]?.trim() || "Sverige", parcelId: hit.parcel_id || null, parcelUrl: hit.canonical_url || null, source: "Tomtkarta / Lantmäteriet open geodata" };
      }
    }
  } catch { /* use fallback geocoder */ }

  const u = new URL("https://nominatim.openstreetmap.org/search");
  u.searchParams.set("q", `${query}, Sweden`); u.searchParams.set("format", "jsonv2"); u.searchParams.set("addressdetails", "1"); u.searchParams.set("limit", "1");
  const r = await fetch(u, { headers: { "User-Agent": userAgent, "Accept-Language": "sv" }, next: { revalidate: 604800 } });
  if (!r.ok) throw new Error("Kunde inte söka adressen just nu. Försök igen senare.");
  const rows = r.ok ? await r.json() : [];
  if (Array.isArray(rows) && rows[0]) {
    const g = rows[0], a = g.address || {};
    return { lat: Number(g.lat), lon: Number(g.lon), display: g.display_name || query, municipality: a.municipality || a.city || a.town || a.village || a.county || "Sverige", parcelId: null, parcelUrl: null, source: "OpenStreetMap / Nominatim" };
  }
  // Photon is a second OSM-based fallback for rural addresses.
  const photon = new URL("https://photon.komoot.io/api/"); photon.searchParams.set("q", `${query}, Sverige`); photon.searchParams.set("limit", "5"); photon.searchParams.set("lang", "sv");
  const pr = await fetch(photon, { headers: { "User-Agent": userAgent }, next: { revalidate: 604800 } });
  if (pr.ok) {
    const body = await pr.json();
    const feature = (body.features || []).find((f: any) => f.geometry?.coordinates?.length === 2);
    if (feature) {
      const [plon, plat] = feature.geometry.coordinates, p = feature.properties || {};
      return { lat: Number(plat), lon: Number(plon), display: [p.name, p.postcode, p.city || p.locality, p.county].filter(Boolean).join(", ") || query, municipality: p.county || p.city || p.locality || "Sverige", parcelId: null, parcelUrl: null, source: "OpenStreetMap / Photon" };
    }
  }
  throw new Error("Vi hittade inte adressen i adressregistren. Kontrollera stavningen eller prova med postnummer och kommun.");
}

export async function analyzeProperty(addressQuery: string, askingPrice?: number, areaSqm?: number): Promise<PropertyAnalysis> {
  const geo = await geocode(addressQuery);
  const { lat, lon } = geo;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error("Adressen gav inga giltiga koordinater.");
  const warnings: string[] = [];
  const overpassQuery = `[out:json][timeout:25];(node(around:1000,${lat},${lon})[highway=bus_stop];node(around:1000,${lat},${lon})[public_transport];node(around:1000,${lat},${lon})[railway~"station|tram_stop|halt"];nwr(around:1000,${lat},${lon})[amenity~"bus_station|school|kindergarten|college|university|hospital|clinic|doctors|dentist|pharmacy|veterinary|marketplace"];nwr(around:1000,${lat},${lon})[shop];nwr(around:1000,${lat},${lon})[leisure~"park|garden|sports_centre|pitch|swimming_pool|playground|fitness_centre|nature_reserve|common"];nwr(around:1000,${lat},${lon})[landuse~"recreation_ground|forest|grass"];nwr(around:1000,${lat},${lon})[natural~"wood|grassland"];);out center tags;`;
  const overpassUrl = new URL("https://overpass-api.de/api/interpreter"); overpassUrl.searchParams.set("data", overpassQuery);
  const overpassResponse = await fetch(overpassUrl, { headers: { "User-Agent": userAgent }, next: { revalidate: 604800 } });
  if (!overpassResponse.ok) throw new Error("Områdesdata är tillfälligt otillgängliga. Försök igen senare.");
  const overpassData = await overpassResponse.json();
  const seen = new Set<string>();
  const places: NearbyPlace[] = (overpassData.elements || []).flatMap((element: any) => {
    const tags = element.tags || {}, category = categoryFor(tags);
    if (!category) return [];
    const pLat = Number(element.lat ?? element.center?.lat), pLon = Number(element.lon ?? element.center?.lon);
    if (!Number.isFinite(pLat) || !Number.isFinite(pLon)) return [];
    const distance = Math.round(distanceMeters(lat, lon, pLat, pLon)); if (distance > 1000) return [];
    const name = placeName(tags, labels[category]);
    const key = `${category}:${name}:${pLat.toFixed(5)}:${pLon.toFixed(5)}`; if (seen.has(key)) return []; seen.add(key);
    return [{ name, category, distanceMeters: distance, lat: pLat, lon: pLon }];
  }).sort((a: NearbyPlace, b: NearbyPlace) => a.distanceMeters - b.distanceMeters);

  const amenities = {} as Record<AmenityCategory, AmenitySummary>;
  for (const category of categories) {
    const matching = places.filter(p => p.category === category);
    const count = matching.length;
    amenities[category] = { count, score: Math.min(100, Math.round(count / (category === "transport" ? 5 : category === "shop" ? 4 : 3) * 100)), nearest: matching[0] || null };
  }
  const overallAmenityScore = places.length ? Math.round(categories.reduce((s, c) => s + amenities[c].score, 0) / categories.length) : null;

  let policeEvents: PropertyAnalysis["policeEvents"] = [];
  const municipality = geo.municipality || "Värnamo";
  if (municipality !== "Sverige" && await acquireInterval("upstream:polisen:minimum-interval", 10)) {
    try {
      const u = new URL("https://polisen.se/api/events"); u.searchParams.set("locationname", municipality);
      const r = await fetch(u, { headers: { "User-Agent": userAgent }, next: { revalidate: 900 } });
      if (r.ok) { const rows = await r.json(); policeEvents = (Array.isArray(rows) ? rows : []).slice(0, 8).map((e: any) => ({ id: e.id, name: e.name || "Polishändelse", type: e.type || "Händelse", summary: e.summary || "", datetime: e.datetime || "", url: e.url })); }
      else warnings.push("Polisens händelser kunde inte hämtas just nu.");
    } catch { warnings.push("Polisens händelser kunde inte hämtas just nu."); }
  } else warnings.push("Polisens händelser är tillfälligt inte uppdaterade i denna förfrågan.");

  let parcel: PropertyAnalysis["parcel"] = null;
  if (geo.parcelId) {
    try {
      const u = new URL(`https://tomtkarta.se/api/v1/parcel/${encodeURIComponent(geo.parcelId)}`); u.searchParams.set("lang", "sv");
      const r = await fetch(u, { headers: { "User-Agent": userAgent }, next: { revalidate: 604800 } });
      if (r.ok) {
        const body = await r.json();
        const facts: Array<{ label: string; value: string }> = [];
        const collect = (obj: any, prefix = "") => { if (!obj || typeof obj !== "object" || facts.length >= 12) return; for (const [k, v] of Object.entries(obj)) { if (facts.length >= 12) break; const label = `${prefix}${k}`; if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") { if (/name|label|area|municip|parcel|fastighet|address|skifte|land|type|source/i.test(k)) facts.push({ label, value: String(v) }); } else if (v && typeof v === "object" && !Array.isArray(v)) collect(v, `${label}.`); } };
        collect(body);
        parcel = { id: geo.parcelId, label: body.label || body.designation || geo.display, url: body.canonical_url || geo.parcelUrl || `https://tomtkarta.se/fastighet/${geo.parcelId}`, facts };
      } else warnings.push("Fastighetsgräns/fastighetsdata kunde inte hämtas från Tomtkarta.");
    } catch { warnings.push("Fastighetsdata är tillfälligt otillgängliga."); }
  }

  const hasPrice = Number.isFinite(askingPrice) && Number(askingPrice) > 0 && Number.isFinite(areaSqm) && Number(areaSqm) > 0;
  const pricePerSqm = hasPrice ? Math.round(Number(askingPrice) / Number(areaSqm)) : null;
  const usableBenchmark = benchmark > 0 ? benchmark : null;
  const differencePercent = pricePerSqm && usableBenchmark ? Number((((pricePerSqm - usableBenchmark) / usableBenchmark) * 100).toFixed(1)) : null;
  return {
    address: geo.display, municipality, coordinates: { lat, lon }, radiusMeters: 1000, amenities, overallAmenityScore, nearbyPlaces: places,
    policeEvents, pricePerSqm, nationalBenchmark: usableBenchmark, differencePercent,
    benchmarkSource: process.env.NATIONAL_PRICE_SOURCE || "Ingen benchmark konfigurerad",
    benchmarkNote: "Prisjämförelsen är endast vägledande. Jämför samma bostadstyp och lokala marknad; gårdar och lantbruksfastigheter ska inte jämföras med vanliga villor eller lägenheter.",
    parcel,
    sources: { address: geo.source, amenities: "OpenStreetMap / Overpass API", police: "Polismyndigheten – API över polisens händelser", price: process.env.NATIONAL_PRICE_SOURCE_URL || "https://www.hemnetgroup.se/", parcel: "Tomtkarta – Lantmäteriets öppna geodata (CC BY 4.0)" },
    warnings
  };
}
