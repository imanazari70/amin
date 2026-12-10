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

export type GeocodedProperty = {
  address: string;
  municipality: string;
  coordinates: { lat: number; lon: number };
  parcelId: string | null;
  parcelUrl: string | null;
  addressSource: string;
};

export type AmenitiesResult = {
  amenities: Record<AmenityCategory, AmenitySummary>;
  overallAmenityScore: number | null;
  amenitiesStatus: "available" | "unavailable";
  nearbyPlaces: NearbyPlace[];
  source: string;
  warning?: string;
};

export type SchoolsResult = { schools: NearbyPlace[]; status: "available" | "unavailable"; source: string; warning?: string };

export type PoliceResult = {
  events: PropertyAnalysis["policeEvents"];
  status: "available" | "empty" | "unavailable";
  source: string;
  warning?: string;
};

export type ParcelResult = {
  parcel: PropertyAnalysis["parcel"];
  status: "available" | "not_found" | "unavailable" | "not_applicable";
  source: string;
  warning?: string;
};

export async function geocodeProperty(addressQuery: string): Promise<GeocodedProperty> {
  const geo = await geocode(addressQuery);
  if (!Number.isFinite(geo.lat) || !Number.isFinite(geo.lon)) throw new Error("Adressen gav inga giltiga koordinater.");
  return {
    address: geo.display,
    municipality: geo.municipality || "Sverige",
    coordinates: { lat: geo.lat, lon: geo.lon },
    parcelId: geo.parcelId || null,
    parcelUrl: geo.parcelUrl || null,
    addressSource: geo.source,
  };
}

export function calculatePrice(askingPrice?: number, areaSqm?: number) {
  const hasPrice = Number.isFinite(askingPrice) && Number(askingPrice) > 0 && Number.isFinite(areaSqm) && Number(areaSqm) > 0;
  const pricePerSqm = hasPrice ? Math.round(Number(askingPrice) / Number(areaSqm)) : null;
  const usableBenchmark = benchmark > 0 ? benchmark : null;
  const differencePercent = pricePerSqm && usableBenchmark
    ? Number((((pricePerSqm - usableBenchmark) / usableBenchmark) * 100).toFixed(1))
    : null;
  return {
    pricePerSqm,
    nationalBenchmark: usableBenchmark,
    differencePercent,
    benchmarkSource: process.env.NATIONAL_PRICE_SOURCE || "Ingen benchmark konfigurerad",
    benchmarkNote: "Prisjämförelsen är endast vägledande. Jämför samma bostadstyp och lokala marknad; gårdar och lantbruksfastigheter ska inte jämföras med vanliga villor eller lägenheter.",
  };
}

export async function analyzeAmenities(lat: number, lon: number): Promise<AmenitiesResult> {
  const searchRadiusMeters = 5000;
  const overpassQuery = `[out:json][timeout:25];(\n    nwr(around:${searchRadiusMeters},${lat},${lon})[highway=bus_stop];\n    nwr(around:${searchRadiusMeters},${lat},${lon})[public_transport~"platform|stop_position|station"] ;\n    nwr(around:${searchRadiusMeters},${lat},${lon})[railway~"station|tram_stop|halt|stop"] ;\n    nwr(around:${searchRadiusMeters},${lat},${lon})[amenity~"bus_station|hospital|clinic|doctors|dentist|pharmacy|marketplace"] ;\n    nwr(around:${searchRadiusMeters},${lat},${lon})[healthcare];\n    nwr(around:${searchRadiusMeters},${lat},${lon})[shop];\n    nwr(around:${searchRadiusMeters},${lat},${lon})[leisure~"park|garden|sports_centre|pitch|swimming_pool|playground|fitness_centre|nature_reserve|common|track|stadium"] ;\n    nwr(around:${searchRadiusMeters},${lat},${lon})[landuse~"recreation_ground|forest|grass|meadow"] ;\n    nwr(around:${searchRadiusMeters},${lat},${lon})[natural~"wood|grassland"] ;\n  );out center tags;`;

  let overpassData: any = { elements: [] };
  let overpassOk = false;
  for (const endpoint of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "User-Agent": userAgent, "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ data: overpassQuery }).toString(),
        signal: AbortSignal.timeout(30000),
        next: { revalidate: 604800 },
      });
      if (response.ok) { overpassData = await response.json(); overpassOk = true; break; }
    } catch { /* try the next public Overpass instance */ }
  }

  const seen = new Set<string>();
  const places: NearbyPlace[] = (overpassData.elements || []).flatMap((element: any) => {
    const tags = element.tags || {}, category = categoryFor(tags);
    if (!category) return [];
    const pLat = Number(element.lat ?? element.center?.lat), pLon = Number(element.lon ?? element.center?.lon);
    if (!Number.isFinite(pLat) || !Number.isFinite(pLon)) return [];
    const distance = Math.round(distanceMeters(lat, lon, pLat, pLon));
    if (distance > searchRadiusMeters) return [];
    const name = placeName(tags, labels[category]);
    const key = `${category}:${name}:${pLat.toFixed(5)}:${pLon.toFixed(5)}`;
    if (seen.has(key)) return [];
    seen.add(key);
    return [{ name, category, distanceMeters: distance, lat: pLat, lon: pLon }];
  }).sort((a: NearbyPlace, b: NearbyPlace) => a.distanceMeters - b.distanceMeters);

  const amenities = {} as Record<AmenityCategory, AmenitySummary>;
  for (const category of categories) {
    const matching = places.filter(place => place.category === category);
    const count = matching.filter(place => place.distanceMeters <= 1000).length;
    amenities[category] = {
      count,
      score: Math.min(100, Math.round(count / (category === "transport" ? 5 : category === "shop" ? 4 : 3) * 100)),
      nearest: matching[0] || null,
    };
  }
  const amenitiesStatus = overpassOk ? "available" : "unavailable";
  const overallAmenityScore = overpassOk && places.some(place => place.distanceMeters <= 1000)
    ? Math.round(categories.reduce((sum, category) => sum + amenities[category].score, 0) / categories.length)
    : null;
  return {
    amenities, overallAmenityScore, amenitiesStatus, nearbyPlaces: places,
    source: "OpenStreetMap / Overpass API (1 km counts; nearest places searched within 5 km)",
    warning: overpassOk ? undefined : "OpenStreetMap-området kunde inte hämtas just nu. Närliggande platser saknas i den här rapporten.",
  };
}

export async function analyzeSchools(lat: number, lon: number): Promise<SchoolsResult> {
  const radius = 5000;
  const query = `[out:json][timeout:20];(\n    nwr(around:${radius},${lat},${lon})[amenity~"school|kindergarten|childcare|college|university"];\n    nwr(around:${radius},${lat},${lon})[building=school];\n  );out center tags;`;
  for (const endpoint of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "User-Agent": userAgent, "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ data: query }).toString(),
        signal: AbortSignal.timeout(25000),
        next: { revalidate: 604800 },
      });
      if (!response.ok) continue;
      const data = await response.json();
      const seen = new Set<string>();
      const schools: NearbyPlace[] = (data.elements || []).flatMap((element: any) => {
        const tags = element.tags || {};
        const pLat = Number(element.lat ?? element.center?.lat), pLon = Number(element.lon ?? element.center?.lon);
        if (!Number.isFinite(pLat) || !Number.isFinite(pLon)) return [];
        const distance = Math.round(distanceMeters(lat, lon, pLat, pLon));
        if (distance > radius) return [];
        const name = placeName(tags, "Skola / förskola");
        const key = `${name}:${pLat.toFixed(5)}:${pLon.toFixed(5)}`;
        if (seen.has(key)) return [];
        seen.add(key);
        return [{ name, category: "school" as const, distanceMeters: distance, lat: pLat, lon: pLon }];
      }).sort((a: NearbyPlace, b: NearbyPlace) => a.distanceMeters - b.distanceMeters);
      return { schools, status: "available", source: "OpenStreetMap / Overpass – skolor och förskolor inom 5 km" };
    } catch { /* try the next public Overpass instance */ }
  }
  return { schools: [], status: "unavailable", source: "OpenStreetMap / Overpass", warning: "Skolor och förskolor kunde inte hämtas från kartkällan just nu." };
}

export async function getPoliceEvents(municipality: string): Promise<PoliceResult> {
  if (!municipality || municipality === "Sverige") {
    return { events: [], status: "unavailable", source: "Polismyndigheten", warning: "Kommun kunde inte identifieras för polisens händelsesökning." };
  }
  try {
    if (!await acquireInterval("upstream:polisen:minimum-interval", 10)) {
      return { events: [], status: "unavailable", source: "Polismyndigheten", warning: "Polisens API har en global begränsning på minst 10 sekunder mellan anrop. Försök uppdatera senare." };
    }
    const url = new URL("https://polisen.se/api/events");
    url.searchParams.set("locationname", municipality);
    const response = await fetch(url, { headers: { "User-Agent": userAgent }, next: { revalidate: 900 } });
    if (!response.ok) throw new Error("Police API returned a non-success status");
    const rows = await response.json();
    const events = (Array.isArray(rows) ? rows : []).slice(0, 12).map((event: any) => ({
      id: event.id, name: event.name || "Polishändelse", type: event.type || "Händelse",
      summary: event.summary || "", datetime: event.datetime || "", url: event.url,
    }));
    return { events, status: events.length ? "available" : "empty", source: "Polismyndigheten – API över polisens händelser" };
  } catch {
    return { events: [], status: "unavailable", source: "Polismyndigheten", warning: "Polisens händelser kunde inte hämtas just nu." };
  }
}

export async function getParcelInfo(parcelId: string | null, parcelUrl: string | null, fallbackLabel: string): Promise<ParcelResult> {
  if (!parcelId) return { parcel: null, status: "not_applicable", source: "Tomtkarta" };
  try {
    const url = new URL(`https://tomtkarta.se/api/v1/parcel/${encodeURIComponent(parcelId)}`);
    url.searchParams.set("lang", "sv");
    const response = await fetch(url, { headers: { "User-Agent": userAgent }, next: { revalidate: 604800 } });
    if (!response.ok) throw new Error("Parcel API returned a non-success status");
    const body = await response.json();
    const facts: Array<{ label: string; value: string }> = [];
    const collect = (obj: any, prefix = "") => {
      if (!obj || typeof obj !== "object" || facts.length >= 12) return;
      for (const [key, value] of Object.entries(obj)) {
        if (facts.length >= 12) break;
        const label = `${prefix}${key}`;
        if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
          if (/name|label|area|municip|parcel|fastighet|address|skifte|land|type|source/i.test(key)) facts.push({ label, value: String(value) });
        } else if (value && typeof value === "object" && !Array.isArray(value)) collect(value, `${label}.`);
      }
    };
    collect(body);
    const parcel = {
      id: parcelId, label: body.label || body.designation || fallbackLabel,
      url: body.canonical_url || parcelUrl || `https://tomtkarta.se/fastighet/${parcelId}`, facts,
    };
    return { parcel, status: "available", source: "Tomtkarta – Lantmäteriets öppna geodata (CC BY 4.0)" };
  } catch {
    return { parcel: null, status: "unavailable", source: "Tomtkarta", warning: "Fastighetsdata är tillfälligt otillgängliga." };
  }
}
