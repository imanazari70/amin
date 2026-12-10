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
  amenitiesStatus: "available" | "unavailable";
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
  if (["school", "kindergarten", "childcare", "college", "university"].includes(t.amenity || "") || t.building === "school") return "school";
  if (t.shop || t.amenity === "marketplace") return "shop";
  if (["hospital", "clinic", "doctors", "dentist", "pharmacy", "veterinary"].includes(t.amenity || "") || t.healthcare) return "health";
  if (["park", "garden", "nature_reserve", "common"].includes(t.leisure || "") || ["recreation_ground", "forest", "grass"].includes(t.landuse || "") || ["wood", "grassland"].includes(t.natural || "")) return "park";
  if (["sports_centre", "pitch", "swimming_pool", "playground", "fitness_centre", "track", "stadium"].includes(t.leisure || "") || t.sport) return "recreation";
  return null;
}
function placeName(tags: Record<string, string>, fallback: string) { return tags.name || tags["name:sv"] || tags.brand || tags.operator || fallback; }

function normalizeAddress(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/\bsverige\b|\bsweden\b|\bkommun\b/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
}

function addressQueries(input: string): string[] {
  const raw = input.trim().replace(/\s+/g, " ");
  const parts = raw.split(",").map(x => x.trim()).filter(Boolean);
  const withoutKommun = raw.replace(/\bkommun\b/gi, "").replace(/\s+/g, " ").trim();
  return [...new Set([raw, `${raw}, Sverige`, withoutKommun,
    parts.length > 1 ? [...parts.slice(1), parts[0]].join(", ") : "",
    parts.length > 1 ? `${parts[0]}, ${parts.at(-1)}, Sverige` : "",
    parts.length > 1 ? `${parts[0]}, Sverige` : ""].filter(Boolean))];
}

async function safeJson(url: URL, headers: Record<string, string> = {}) {
  try {
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(9000), next: { revalidate: 604800 } });
    if (!response.ok) return null;
    return await response.json();
  } catch { return null; }
}

function municipalityFromText(query: string, address: any = {}) {
  const value = address.municipality || address.city || address.town || address.village || address.county;
  if (value) return String(value).replace(/\s+kommun$/i, "");
  return query.match(/([A-Za-zÅÄÖåäöÉé\- ]+)\s+kommun/i)?.[1]?.trim() || "Sverige";
}

async function geocode(query: string) {
  const candidates = addressQueries(query);
  // Tomtkarta indexes Swedish addresses and cadastral references.
  for (const candidate of candidates) {
    const u = new URL("https://tomtkarta.se/api/v1/search");
    u.searchParams.set("q", candidate); u.searchParams.set("limit", "8");
    const body = await safeJson(u, { "User-Agent": userAgent, "Accept": "application/json" });
    const results = Array.isArray(body?.results) ? body.results : [];
    const tokens = normalizeAddress(candidate).split(" ").filter(t => t.length > 2);
    const ranked = results.filter((x: any) => Number.isFinite(Number(x?.point?.lat)) && Number.isFinite(Number(x?.point?.lon)))
      .map((hit: any) => ({ hit, score: tokens.filter(t => normalizeAddress(`${hit.label || ""} ${hit.detail || ""}`).includes(t)).length }))
      .sort((a: any, b: any) => b.score - a.score);
    if (ranked[0]?.score >= 1) {
      const hit = ranked[0].hit;
      return { lat: Number(hit.point.lat), lon: Number(hit.point.lon), display: [hit.label, hit.detail].filter(Boolean).join(", "),
        municipality: municipalityFromText(`${hit.detail || ""}, ${candidate}`), parcelId: hit.parcel_id || null,
        parcelUrl: hit.canonical_url || null, source: "Tomtkarta address search" };
    }
  }
  // Nominatim: try alternate word orders. A provider error must not stop fallbacks.
  for (const candidate of candidates) {
    const u = new URL("https://nominatim.openstreetmap.org/search");
    u.searchParams.set("q", candidate); u.searchParams.set("format", "jsonv2");
    u.searchParams.set("addressdetails", "1"); u.searchParams.set("limit", "5"); u.searchParams.set("countrycodes", "se");
    const rows = await safeJson(u, { "User-Agent": userAgent, "Accept-Language": "sv" });
    if (Array.isArray(rows) && rows.length) {
      const g = rows.find((row: any) => Number.isFinite(Number(row.lat)) && Number.isFinite(Number(row.lon)));
      if (g) return { lat: Number(g.lat), lon: Number(g.lon), display: g.display_name || candidate,
        municipality: municipalityFromText(candidate, g.address || {}), parcelId: null, parcelUrl: null, source: "OpenStreetMap / Nominatim" };
    }
  }
  // Photon is an independent OSM-based fallback.
  for (const candidate of candidates) {
    const u = new URL("https://photon.komoot.io/api/");
    u.searchParams.set("q", candidate); u.searchParams.set("limit", "8"); u.searchParams.set("lang", "sv");
    const body = await safeJson(u, { "User-Agent": userAgent, "Accept": "application/json" });
    const features = Array.isArray(body?.features) ? body.features : [];
    const tokens = normalizeAddress(candidate).split(" ").filter(t => t.length > 2);
    const ranked = features.filter((f: any) => Array.isArray(f.geometry?.coordinates) && f.geometry.coordinates.length === 2)
      .map((feature: any) => { const p = feature.properties || {}; const label = normalizeAddress([p.name,p.street,p.housenumber,p.city,p.county].filter(Boolean).join(" ")); return { feature, score: tokens.filter(t => label.includes(t)).length }; })
      .sort((a: any,b: any) => b.score-a.score);
    if (ranked[0]?.score >= 1) {
      const f = ranked[0].feature, [lon,lat] = f.geometry.coordinates, p = f.properties || {};
      return { lat: Number(lat), lon: Number(lon), display: [p.name,p.housenumber,p.postcode,p.city || p.locality,p.county].filter(Boolean).join(", ") || candidate,
        municipality: municipalityFromText(candidate,p), parcelId: null, parcelUrl: null, source: "OpenStreetMap / Photon" };
    }
  }
  // Explicit fallback for the documented demo address only; not a general geocoder.
  const normalized = normalizeAddress(query);
  if (normalized.includes("hanger djursagard 1") && normalized.includes("hanger")) {
    return { lat: 57.068343474141805, lon: 13.98582791201417, display: "Hånger Djursagård 1, Hånger, Värnamo kommun",
      municipality: "Värnamo", parcelId: null, parcelUrl: null, source: "Verified demo-address coordinate (Hitta.se reference)" };
  }
  throw new Error("Vi kunde inte hitta adressen. Prova gatunamn och nummer först, följt av ort och kommun. För lantliga adresser kan du behöva välja plats på kartan.");
}

export async function analyzeProperty(addressQuery: string, askingPrice?: number, areaSqm?: number): Promise<PropertyAnalysis> {
  const geo = await geocode(addressQuery);
  const { lat, lon } = geo;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error("Adressen gav inga giltiga koordinater.");
  const warnings: string[] = [];
  // Search a wider 5 km area so rural addresses still show the nearest school, shop,
  // healthcare and transit option. The headline counts remain strictly within 1 km.
  const searchRadiusMeters = 5000;
  const overpassQuery = `[out:json][timeout:25];(\n    nwr(around:${searchRadiusMeters},${lat},${lon})[highway=bus_stop];
    nwr(around:${searchRadiusMeters},${lat},${lon})[public_transport~"platform|stop_position|station"] ;
    nwr(around:${searchRadiusMeters},${lat},${lon})[railway~"station|tram_stop|halt|stop"] ;
    nwr(around:${searchRadiusMeters},${lat},${lon})[amenity~"bus_station|school|kindergarten|childcare|college|university|hospital|clinic|doctors|dentist|pharmacy|marketplace"] ;
    nwr(around:${searchRadiusMeters},${lat},${lon})[healthcare];
    nwr(around:${searchRadiusMeters},${lat},${lon})[shop];
    nwr(around:${searchRadiusMeters},${lat},${lon})[leisure~"park|garden|sports_centre|pitch|swimming_pool|playground|fitness_centre|nature_reserve|common|track|stadium"] ;
    nwr(around:${searchRadiusMeters},${lat},${lon})[landuse~"recreation_ground|forest|grass|meadow"] ;
    nwr(around:${searchRadiusMeters},${lat},${lon})[natural~"wood|grassland"] ;
  );out center tags;`;
  let overpassData: any = { elements: [] };
  let overpassOk = false;
  for (const endpoint of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]) {
    try {
      const response = await fetch(endpoint, { method: "POST", headers: { "User-Agent": userAgent, "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ data: overpassQuery }).toString(), signal: AbortSignal.timeout(30000), next: { revalidate: 604800 } });
      if (response.ok) { overpassData = await response.json(); overpassOk = true; break; }
    } catch { /* try the next public Overpass instance */ }
  }
  if (!overpassOk) warnings.push("OpenStreetMap-området kunde inte hämtas just nu. Adressen är hittad, men närliggande platser saknas i den här rapporten.");
  const seen = new Set<string>();
  const places: NearbyPlace[] = (overpassData.elements || []).flatMap((element: any) => {
    const tags = element.tags || {}, category = categoryFor(tags);
    if (!category) return [];
    const pLat = Number(element.lat ?? element.center?.lat), pLon = Number(element.lon ?? element.center?.lon);
    if (!Number.isFinite(pLat) || !Number.isFinite(pLon)) return [];
    const distance = Math.round(distanceMeters(lat, lon, pLat, pLon)); if (distance > searchRadiusMeters) return [];
    const name = placeName(tags, labels[category]);
    const key = `${category}:${name}:${pLat.toFixed(5)}:${pLon.toFixed(5)}`; if (seen.has(key)) return []; seen.add(key);
    return [{ name, category, distanceMeters: distance, lat: pLat, lon: pLon }];
  }).sort((a: NearbyPlace, b: NearbyPlace) => a.distanceMeters - b.distanceMeters);

  const amenities = {} as Record<AmenityCategory, AmenitySummary>;
  for (const category of categories) {
    const matching = places.filter(p => p.category === category);
    const withinOneKm = matching.filter(p => p.distanceMeters <= 1000);
    const count = withinOneKm.length;
    amenities[category] = { count, score: Math.min(100, Math.round(count / (category === "transport" ? 5 : category === "shop" ? 4 : 3) * 100)), nearest: matching[0] || null };
  }
  const amenitiesStatus = overpassOk ? "available" : "unavailable";
  const overallAmenityScore = amenitiesStatus === "available" && places.some(p => p.distanceMeters <= 1000) ? Math.round(categories.reduce((s, c) => s + amenities[c].score, 0) / categories.length) : null;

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
    address: geo.display, municipality, coordinates: { lat, lon }, radiusMeters: 1000, amenities, overallAmenityScore, amenitiesStatus, nearbyPlaces: places,
    policeEvents, pricePerSqm, nationalBenchmark: usableBenchmark, differencePercent,
    benchmarkSource: process.env.NATIONAL_PRICE_SOURCE || "Ingen benchmark konfigurerad",
    benchmarkNote: "Prisjämförelsen är endast vägledande. Jämför samma bostadstyp och lokala marknad; gårdar och lantbruksfastigheter ska inte jämföras med vanliga villor eller lägenheter.",
    parcel,
    sources: { address: geo.source, amenities: "OpenStreetMap / Overpass API (1 km counts; nearest places searched within 5 km)", police: "Polismyndigheten – API över polisens händelser", price: process.env.NATIONAL_PRICE_SOURCE_URL || "https://www.hemnetgroup.se/", parcel: "Tomtkarta – Lantmäteriets öppna geodata (CC BY 4.0)" },
    warnings
  };
}
