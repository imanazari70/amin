import { analyzeAmenities, analyzeSchools, getPoliceEvents } from "@/lib/property-analysis";
import { DataSection, noData, section, unavailable } from "@/lib/data-contract";
import { getMunicipalHouseMarket } from "@/lib/scb-statistics";
import { getScbArea } from "@/lib/scb-area";

export type IntelligenceInput = {
  lat: number;
  lon: number;
  municipality: string;
  address?: string;
  askingPrice?: number;
  areaSqm?: number;
};

type JsonRecord = Record<string, unknown>;
type MarketData = NonNullable<Awaited<ReturnType<typeof getMunicipalHouseMarket>>["data"]>;
type EducationData = { nearbySchools: unknown[]; koladaMunicipality: unknown | null };
type SafetyData = { policeEvents: unknown[]; bra: unknown | null };
type EnvironmentData = { weather: unknown | null; geology: unknown | null; flood: unknown | null };
type MobilityData = { nearbyPlaces: unknown[]; transit: unknown | null };
type BuildingData = { energy: unknown | null; radon: unknown | null };
type OwnershipData = { askingPrice: number | null; areaSqm: number | null; pricePerSqm: number | null; note: string };
type BrfData = { status: "document_required"; note: string };

const SOURCES = {
  scb: "https://www.scb.se/en/services/open-data-api/",
  skolverket: "https://www.skolverket.se/",
  kolada: "https://www.kolada.se/",
  bra: "https://bra.se/statistik.html",
  police: "https://polisen.se/om-polisen/om-webbplatsen/oppna-data/api-over-polisens-handelser/",
  sgu: "https://www.sgu.se/produkter-och-tjanster/geologiska-data/",
  boverket: "https://www.boverket.se/",
  smhi: "https://opendata.smhi.se/apidocs/",
  mcf: "https://www.mcf.se/",
  trafiklab: "https://www.trafiklab.se/api/",
  osm: "https://www.openstreetmap.org/copyright",
};

async function getJson(url: string, options: RequestInit = {}, revalidate = 3600): Promise<unknown> {
  const response = await fetch(url, {
    ...options,
    headers: { Accept: "application/json", "User-Agent": "BostadsKoll/3.0 (open-data property report)", ...(options.headers || {}) },
    signal: AbortSignal.timeout(12000),
    next: { revalidate },
  } as RequestInit & { next: { revalidate: number } });
  if (!response.ok) throw new Error(`Upstream HTTP ${response.status}`);
  return response.json();
}

function configuredJson(name: string): unknown | null {
  const raw = process.env[name];
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

async function safeConfiguredProvider<T>(
  envUrl: string,
  source: string,
  geographicLevel: string,
  noteWhenMissing: string,
  transform?: (payload: unknown) => T,
): Promise<DataSection<T>> {
  const url = process.env[envUrl];
  if (!url) return noData<T>(source, noteWhenMissing, geographicLevel);
  try {
    const payload = await getJson(url, {}, 86400);
    const data = transform ? transform(payload) : payload as T;
    if (data === null || data === undefined || (Array.isArray(data) && data.length === 0)) {
      return noData<T>(source, "Källan svarade, men innehöll inga observationer för den efterfrågade platsen.", geographicLevel);
    }
    return section({ status: "success", data, source: [source, url], geographicLevel });
  } catch (error) {
    return section<T>({ status: "error", data: null, source: [source], geographicLevel, error: error instanceof Error ? error.message : "Datakällan kunde inte nås." });
  }
}

async function getScbMarket(municipality: string): Promise<DataSection<MarketData>> {
  return getMunicipalHouseMarket(municipality);
}

async function getKolada(municipality: string): Promise<DataSection<unknown>> {
  try {
    const url = new URL("https://api.kolada.se/v2/municipality");
    url.searchParams.set("title", municipality);
    const payload = await getJson(url.toString(), {}, 86400) as { values?: unknown[] };
    const rows = Array.isArray(payload?.values) ? payload.values : [];
    const exact = rows.find((row: any) => String(row.title || "").toLocaleLowerCase("sv") === municipality.toLocaleLowerCase("sv"));
    if (!exact) return noData(SOURCES.kolada, "Kommunen kunde inte matchas i Koladas register. Kommunbaserade nyckeltal kräver dessutom val av indikator och mätår.", "kommun");
    return section({ status: "partial", data: exact, source: [SOURCES.kolada, "https://api.kolada.se/v2/municipality"], geographicLevel: "kommun", note: "Kommunmetadata hämtad. Jämförbara kvalitetsindikatorer kräver KPI-val och period." });
  } catch (error) {
    return section<unknown>({ status: "error", data: null, source: [SOURCES.kolada], geographicLevel: "kommun", error: error instanceof Error ? error.message : "Kolada kunde inte nås." });
  }
}

async function getSmhi(lat: number, lon: number): Promise<DataSection<unknown>> {
  const url = `https://opendata-download-metfcst.smhi.se/api/category/pmp3g/version/2/geotype/point/lon/${lon.toFixed(4)}/lat/${lat.toFixed(4)}/data.json`;
  try {
    const payload = await getJson(url, {}, 1800) as { approvedTime?: string; referenceTime?: string; timeSeries?: unknown[] };
    const points = Array.isArray(payload?.timeSeries) ? payload.timeSeries.slice(0, 24) : [];
    if (!points.length) return noData(SOURCES.smhi, "SMHI returnerade ingen prognos för koordinaterna.", "koordinat / punkt");
    return section({ status: "success", data: { referenceTime: payload.referenceTime, approvedTime: payload.approvedTime, timeSeries: points }, source: [SOURCES.smhi, url], geographicLevel: "koordinat / punkt", period: "Prognos, kommande 24 tidssteg" });
  } catch (error) {
    return section<unknown>({ status: "error", data: null, source: [SOURCES.smhi], geographicLevel: "koordinat / punkt", error: error instanceof Error ? error.message : "SMHI kunde inte nås." });
  }
}

async function getPolice(municipality: string): Promise<DataSection<SafetyData>> {
  try {
    const result = await getPoliceEvents(municipality);
    const events = Array.isArray(result.events) ? result.events : [];
    const braUrl = process.env.BRA_DATA_URL;
    let bra: unknown | null = null;
    if (braUrl) {
      try { bra = await getJson(braUrl, {}, 86400); } catch { /* keep police events available independently */ }
    }
    if (!events.length && !bra) return noData(SOURCES.police, "Inga publicerade polishändelser i svaret och ingen Brå-datamängd har konfigurerats. Detta är inte ett mått på faktisk brottslighet.", "kommun");
    return section({ status: bra ? "success" : "partial", data: { policeEvents: events, bra }, source: [SOURCES.police, ...(braUrl ? [SOURCES.bra, braUrl] : [])], geographicLevel: "kommun", note: "Polishändelser är publicerade händelser och får inte tolkas som fullständig brottsstatistik eller exakta adresspositioner." });
  } catch (error) {
    return section<SafetyData>({ status: "error", data: null, source: [SOURCES.police, SOURCES.bra], geographicLevel: "kommun", error: error instanceof Error ? error.message : "Säkerhetsdata kunde inte hämtas." });
  }
}

async function getEducation(lat: number, lon: number, municipality: string): Promise<DataSection<EducationData>> {
  const apiRoot = "https://api.skolverket.se/planned-educations/v4";
  const headers = { Accept: "application/vnd.skolverket.plannededucations.api.v4.hal+json" };
  try {
    const [nearbyResponse, kolada] = await Promise.all([
      getJson(apiRoot + "/compact-school-units?latitude=" + lat + "&longitude=" + lon + "&distance=5&coordinateSystemType=WGS84&page=0&size=100", { headers }, 86400),
      getKolada(municipality),
    ]);
    const embedded = (nearbyResponse as any)?.body?._embedded;
    const units = Array.isArray(embedded?.compactSchoolUnits) ? embedded.compactSchoolUnits : [];
    const unique = new Map<string, any>();
    for (const unit of units) {
      if (!unit.schoolUnitCode || unique.has(String(unit.schoolUnitCode))) continue;
      const schoolLat = Number(unit.wgs84Latitude), schoolLon = Number(unit.wgs84Longitude);
      if (!Number.isFinite(schoolLat) || !Number.isFinite(schoolLon) || (schoolLat === 0 && schoolLon === 0)) continue;
      const deltaLat = (schoolLat - lat) * Math.PI / 360;
      const deltaLon = (schoolLon - lon) * Math.PI / 360;
      const a = Math.sin(deltaLat) ** 2 + Math.cos(lat * Math.PI / 180) * Math.cos(schoolLat * Math.PI / 180) * Math.sin(deltaLon) ** 2;
      unique.set(String(unit.schoolUnitCode), { code: String(unit.schoolUnitCode), name: unit.schoolUnitName, latitude: schoolLat, longitude: schoolLon, schoolForms: unit.educationEventTypeOfSchooling || null, distanceKm: Number((6371 * 2 * Math.asin(Math.sqrt(a))).toFixed(2)) });
    }
    const nearbySchools = [...unique.values()].sort((a, b) => a.distanceKm - b.distanceKm);
    const statistics = await Promise.all(nearbySchools.slice(0, 8).map(async school => {
      const schoolForm = String(school.schoolForms || "").split(",").find((form: string) => ["gr", "fsk", "gy"].includes(form)) || "gr";
      const statsUrl = apiRoot + "/school-units/" + encodeURIComponent(school.code) + "/statistics/" + schoolForm;
      try {
        const response = await getJson(statsUrl, { headers }, 86400) as any;
        return { schoolCode: school.code, schoolName: school.name, schoolForm, distanceKm: school.distanceKm, statistics: response?.body || null, sourceUrl: statsUrl };
      } catch {
        return { schoolCode: school.code, schoolName: school.name, schoolForm, distanceKm: school.distanceKm, statistics: null, sourceUrl: statsUrl, note: "Skolverket publicerade ingen statistik för denna skolenhet/skolform." };
      }
    }));
    const hasOfficialStats = statistics.some(item => item.statistics !== null);
    if (!nearbySchools.length && kolada.data === null) return noData(SOURCES.skolverket, "Skolverkets register och Kolada returnerade inga uppgifter för den här platsen.", "5 km + kommun");
    return section({
      status: hasOfficialStats ? "success" : "partial",
      data: { nearbySchools: statistics.length ? statistics : nearbySchools, koladaMunicipality: kolada.data },
      source: [apiRoot + "/compact-school-units", apiRoot + "/school-units/{schoolUnitCode}/statistics/{schoolForm}", SOURCES.kolada],
      geographicLevel: "skolenhet inom 5 km + kommun",
      note: hasOfficialStats ? "Skolornas lägen och tillgängliga nyckeltal hämtas från Skolverkets API. Vissa nyckeltal kan saknas eller vara sekretesskyddade vid få elever. Kolada-delen är kommunmetadata, inte skolresultat." : "Skolverkets skolregister hittade enheter, men ingen statistik returnerades för de valda skolformerna. Skolornas lägen är officiella registeruppgifter; inga kvalitetsvärden har uppskattats.",
    });
  } catch (error) {
    return section<EducationData>({ status: "error", data: null, source: [SOURCES.skolverket, SOURCES.kolada], geographicLevel: "5 km + kommun", error: error instanceof Error ? error.message : "Skolverkets API kunde inte nås." });
  }
}

async function getEnvironment(lat: number, lon: number): Promise<DataSection<EnvironmentData>> {
  const [weather, geology, flood] = await Promise.all([
    getSmhi(lat, lon),
    safeConfiguredProvider<unknown>("SGU_DATA_URL", SOURCES.sgu, "regional / kartlager", "SGU:s öppna geodata är en separat karttjänst. För att undvika att felaktigt ange regional risk som fastighetsmätning krävs ett valt SGU-lager och en definierad geografisk fråga."),
    safeConfiguredProvider<unknown>("MCF_FLOOD_DATA_URL", SOURCES.mcf, "regional / kartlager", "Översvämningsportalen visar geografiska riskunderlag. En publicerad lager-URL och ett lagerurval behöver konfigureras innan risk kan redovisas för koordinaten."),
  ]);
  const data = { weather: weather.data, geology: geology.data, flood: flood.data };
  const successful = [weather, geology, flood].filter(x => x.status === "success" || x.status === "partial").length;
  if (!successful) return section({ status: "partial", data, source: [SOURCES.smhi, SOURCES.sgu, SOURCES.mcf], geographicLevel: "punkt + regionala kartlager", note: "Väderprognos och regionala risklager är inte samma sak som mätning av radon eller översvämningsrisk inne på fastigheten." });
  return section({ status: successful === 3 ? "success" : "partial", data, source: [SOURCES.smhi, SOURCES.sgu, SOURCES.mcf], geographicLevel: "punkt + regionala kartlager", note: "SMHI prognos är punktbaserad. SGU och MCF behöver tolkas på respektive kartlagers geografiska upplösning." });
}

async function getMobility(lat: number, lon: number): Promise<DataSection<MobilityData>> {
  try {
    const amenities = await analyzeAmenities(lat, lon);
    const nearbyPlaces = (amenities.nearbyPlaces || []).filter((place: any) => place.category === "transport");
    const apiKey = process.env.TRAFIKLAB_API_KEY;
    const transitUrl = process.env.TRAFIKLAB_API_URL;
    let transit: unknown | null = null;
    if (apiKey && transitUrl) {
      try { transit = await getJson(transitUrl, { headers: { Authorization: `Bearer ${apiKey}` } }, 300); } catch { /* OSM still useful */ }
    }
    if (!nearbyPlaces.length && !transit) return noData(SOURCES.trafiklab, "Inga hållplatser registrerade i OSM inom sökradien. För realtidsavgångar krävs Trafiklab-nyckel och vald API-produkt.", "5 km");
    return section({ status: transit ? "success" : "partial", data: { nearbyPlaces, transit }, source: [SOURCES.osm, SOURCES.trafiklab], geographicLevel: "5 km", note: "OSM visar registrerade hållplatser, inte tidtabell eller faktisk restid. Trafiklab kräver API-nyckel och API-produkt." });
  } catch (error) {
    return section<MobilityData>({ status: "error", data: null, source: [SOURCES.osm, SOURCES.trafiklab], geographicLevel: "5 km", error: error instanceof Error ? error.message : "Transportdata kunde inte hämtas." });
  }
}

async function getBuilding(): Promise<DataSection<BuildingData>> {
  const [energy, radon] = await Promise.all([
    safeConfiguredProvider<unknown>("BOVERKET_ENERGY_DATA_URL", SOURCES.boverket, "byggnad", "Boverkets energideklarationsuppgifter kräver vald åtkomstväg och eventuellt avtal. Ingen deklaration har hämtats för denna fastighet."),
    safeConfiguredProvider<unknown>("RADON_DATA_URL", SOURCES.sgu, "regional / byggnad", "Radon inomhus kan endast fastställas genom mätning i byggnaden. Regionala kartor är en indikation och ersätter inte mätprotokoll."),
  ]);
  const data = { energy: energy.data, radon: radon.data };
  if (!data.energy && !data.radon) return section({ status: "no_data", data, source: [SOURCES.boverket, SOURCES.sgu], geographicLevel: "byggnad", note: "Ingen energideklaration eller inomhusmätning av radon har kopplats till adressen." });
  return section({ status: "partial", data, source: [SOURCES.boverket, SOURCES.sgu], geographicLevel: "byggnad", note: "Kontrollera byggnadens identitet innan regionala uppgifter kopplas till en specifik fastighet." });
}

function getOwnershipCosts(input: IntelligenceInput): DataSection<OwnershipData> {
  const valid = Number.isFinite(input.askingPrice) && Number(input.askingPrice) > 0 && Number.isFinite(input.areaSqm) && Number(input.areaSqm) > 0;
  if (!valid) return noData("Lantmäteriet / Skatteverket", "Ange både pris och boyta för att beräkna pris per m². Lagfart och pantbrev beror dessutom på fastighetstyp, köpeskilling och nya pantbrev.", "fastighet");
  return section({
    status: "partial",
    data: { askingPrice: Number(input.askingPrice), areaSqm: Number(input.areaSqm), pricePerSqm: Math.round(Number(input.askingPrice) / Number(input.areaSqm)), note: "Pris per m² är beräknat från användarens inmatning. Lagfart, pantbrev, fastighetsavgift och driftkostnader är inte inkluderade." },
    source: ["Användarens inmatning"],
    geographicLevel: "objekt",
    note: "Detta är en aritmetisk beräkning, inte en officiell värdering eller fullständig boendekostnad.",
  });
}

function getBrf(): DataSection<BrfData> {
  return noData("Årsredovisning från användaren / Bolagsverket", "Ladda upp BRF:ens senaste årsredovisning för att analysera skuldsättning, räntekänslighet, avgiftsnivå, underhållsplan och kassaflöde. Inget dokument har laddats upp.", "bostadsrättsförening");
}

export async function getPropertyIntelligence(input: IntelligenceInput) {
  const [market, education, safety, environment, mobility, building] = await Promise.all([
    getScbMarket(input.municipality),
    getEducation(input.lat, input.lon, input.municipality),
    getPolice(input.municipality),
    getEnvironment(input.lat, input.lon),
    getMobility(input.lat, input.lon),
    getBuilding(),
  ]);
  const area = await getScbArea(input.lat, input.lon, market.data?.municipalityCode ?? null, input.municipality);
  const ownershipCosts = getOwnershipCosts(input);
  const brf = getBrf();
  const sections: Record<string, DataSection<unknown>> = { area, market, education, safety, environment, mobility, building, ownershipCosts, brf };
  const values = Object.values(sections);
  const available = values.filter(x => x.status === "success" || x.status === "partial").length;
  const noDataCount = values.filter(x => x.status === "no_data" || x.status === "unavailable").length;
  return {
    generatedAt: new Date().toISOString(),
    property: { address: input.address || null, municipality: input.municipality, coordinates: { lat: input.lat, lon: input.lon }, geographicScope: "Per avsnitt anges respektive geografisk nivå." },
    quality: { availableSections: available, totalSections: values.length, noDataSections: noDataCount, status: available === values.length ? "high" : available > 0 ? "partial" : "limited" },
    sections,
  };
}
