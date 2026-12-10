import { noData, section, type DataSection } from "@/lib/data-contract";

const WFS_ROOT = "https://geodata.scb.se/geoserver/stat/wfs";
const DESO_LAYER = "stat:DeSO_2025";
const REGSO_LAYER = "stat:RegSO_2025";

type Feature = {
  type?: string;
  properties?: Record<string, unknown>;
  geometry?: {
    type?: string;
    coordinates?: unknown;
  };
};
type FeatureCollection = { type?: string; features?: Feature[] };

export type ScbArea = {
  desoCode: string;
  regsoCode: string | null;
  regsoName: string | null;
  municipalityCode: string;
  boundaryVersion: "2025";
  boundarySource: string;
  note: string;
};

function propertyValue(properties: Record<string, unknown>, pattern: RegExp): string | null {
  const entry = Object.entries(properties).find(([key]) => pattern.test(key));
  return entry?.[1] == null ? null : String(entry[1]);
}

function pointInRing(point: [number, number], ring: number[][]): boolean {
  const [x, y] = point;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1];
    const xj = ring[j][0], yj = ring[j][1];
    const intersects = ((yi > y) !== (yj > y)) &&
      (x < ((xj - xi) * (y - yi)) / ((yj - yi) || Number.EPSILON) + xi);
    if (intersects) inside = !inside;
  }
  return inside;
}

function pointInPolygon(point: [number, number], coordinates: unknown): boolean {
  if (!Array.isArray(coordinates) || !Array.isArray(coordinates[0])) return false;
  const rings = coordinates as number[][][];
  if (!pointInRing(point, rings[0])) return false;
  return !rings.slice(1).some(ring => pointInRing(point, ring));
}

function featureContainsPoint(feature: Feature, lat: number, lon: number): boolean {
  const geometry = feature.geometry;
  if (!geometry?.coordinates) return false;
  const point: [number, number] = [lon, lat];
  if (geometry.type === "Polygon") return pointInPolygon(point, geometry.coordinates);
  if (geometry.type === "MultiPolygon" && Array.isArray(geometry.coordinates)) {
    return (geometry.coordinates as unknown[]).some(polygon => pointInPolygon(point, polygon));
  }
  return false;
}

async function fetchMunicipalLayer(layer: string, municipalityCode: string): Promise<Feature[]> {
  const url = new URL(WFS_ROOT);
  url.searchParams.set("service", "WFS");
  url.searchParams.set("request", "GetFeature");
  url.searchParams.set("version", "1.1.0");
  url.searchParams.set("typeName", layer);
  url.searchParams.set("outputFormat", "application/json");
  url.searchParams.set("srsName", "EPSG:4326");
  url.searchParams.set("CQL_FILTER", `kommunkod='${municipalityCode}'`);
  const response = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "BostadsKoll/official-open-data" },
    signal: AbortSignal.timeout(20000),
    next: { revalidate: 86400 },
  });
  if (!response.ok) throw new Error(`SCB geodata returned HTTP ${response.status} for ${layer}`);
  const payload = await response.json() as FeatureCollection;
  if (!Array.isArray(payload.features)) throw new Error(`SCB geodata response for ${layer} is not GeoJSON FeatureCollection`);
  return payload.features;
}

export async function getScbArea(
  lat: number,
  lon: number,
  municipalityCode: string | null,
  municipality: string,
): Promise<DataSection<ScbArea>> {
  const desoSource = `${WFS_ROOT}?service=WFS&request=GetFeature&version=1.1.0&typeName=${DESO_LAYER}&outputFormat=application%2Fjson&srsName=EPSG%3A4326`;
  const regsoSource = `${WFS_ROOT}?service=WFS&request=GetFeature&version=1.1.0&typeName=${REGSO_LAYER}&outputFormat=application%2Fjson&srsName=EPSG%3A4326`;
  if (!municipalityCode) {
    return noData("SCB DeSO/RegSO 2025", "Kommunens SCB-kod kunde inte fastställas från den officiella marknadstabellen. Områdesgränser har därför inte gissats.", "kommun → DeSO/RegSO");
  }
  try {
    const [desoFeatures, regsoFeatures] = await Promise.all([
      fetchMunicipalLayer(DESO_LAYER, municipalityCode),
      fetchMunicipalLayer(REGSO_LAYER, municipalityCode),
    ]);
    const deso = desoFeatures.find(feature => featureContainsPoint(feature, lat, lon));
    if (!deso?.properties) {
      return noData("SCB DeSO/RegSO 2025", "Koordinaten kunde inte matchas mot en DeSO-polygon i kommunens officiella gränsdata.", "kommun → DeSO/RegSO");
    }
    const desoCode = propertyValue(deso.properties, /desokod|deso.?code/i);
    const regsoCode = propertyValue(deso.properties, /regsokod|regso.?code/i);
    if (!desoCode) throw new Error("SCB DeSO feature did not expose a recognized DeSO code field.");
    const regso = regsoFeatures.find(feature => {
      if (!feature.properties || !regsoCode) return false;
      return propertyValue(feature.properties, /regsokod|regso.?code/i) === regsoCode;
    });
    const regsoName = regso?.properties
      ? propertyValue(regso.properties, /regsonamn|regso.?name|namn/i)
      : null;
    const data: ScbArea = {
      desoCode,
      regsoCode,
      regsoName,
      municipalityCode,
      boundaryVersion: "2025",
      boundarySource: "SCB öppna geodata WFS",
      note: "DeSO/RegSO är statistiska områden, inte nödvändigtvis lokala stadsdelsnamn. DeSO 2025 innehåller cirka 6 160 områden. Områdeskoden används för att koppla statistik med samma geografiska version.",
    };
    return section({
      status: regsoCode ? "success" : "partial",
      data,
      source: ["SCB öppna geodata – DeSO 2025", desoSource, "SCB öppna geodata – RegSO 2025", regsoSource],
      geographicLevel: "DeSO 2025 (statistiskt delområde) + RegSO 2025",
      period: "Gränsversion 2025-01-01",
      note: "Adressen har matchats geografiskt mot officiella SCB-polygoner. Detta identifierar statistikområdet; det är inte ett påstående om officiella gränser för en namngiven stadsdel.",
    });
  } catch (error) {
    return section<ScbArea>({
      status: "error",
      data: null,
      source: ["SCB öppna geodata – DeSO/RegSO 2025", desoSource, regsoSource],
      geographicLevel: "kommun → DeSO/RegSO",
      error: error instanceof Error ? error.message : "SCB:s områdesgränser kunde inte hämtas.",
    });
  }
}
