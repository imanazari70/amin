import { section, noData, type DataSection } from "@/lib/data-contract";

const SCB_ROOT = "https://statistikdatabasen.scb.se/api/v2";
const MARKET_TABLE = "TAB1169";
const MARKET_TABLE_PAGE = "https://www.statistikdatabasen.scb.se/pxweb/sv/ssd/START__BO__BO0501__BO0501B/FastprisSHRegionAr/";

type ScbDimension = {
  label?: string;
  category?: { index?: Record<string, number>; label?: Record<string, string> };
};
type ScbMetadata = {
  label?: string;
  updated?: string;
  id: string[];
  size: number[];
  dimension: Record<string, ScbDimension>;
};
type ScbDataset = {
  id: string[];
  size: number[];
  dimension: Record<string, ScbDimension>;
  value: Array<number | string | null>;
  source?: string;
  updated?: string;
};

async function scbJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "BostadsKoll/official-open-data" },
    signal: AbortSignal.timeout(15000),
    next: { revalidate: 86400 },
  });
  if (!response.ok) throw new Error(`SCB PxWebApi returned HTTP ${response.status}`);
  return response.json() as Promise<T>;
}

function findMunicipalityCode(metadata: ScbMetadata, municipality: string): string | null {
  const labels = metadata.dimension.Region?.category?.label || {};
  const normalized = (value: string) => value
    .normalize("NFD").replace(/[\\u0300-\\u036f]/g, "")
    .replace(/ kommun$/i, "").trim().toLocaleLowerCase("sv");
  const target = normalized(municipality);
  return Object.entries(labels).find(([, label]) => normalized(label) === target)?.[0] || null;
}

function categoryCodes(dimension: ScbDimension): string[] {
  return Object.keys(dimension.category?.index || {});
}

export type MunicipalHouseMarket = {
  table: string;
  tableTitle: string;
  municipality: string;
  municipalityCode: string;
  propertyType: { code: string; label: string };
  unit: string;
  observations: Array<{ year: string; averageSalePriceSek: number | null; transactions: number | null }>;
  sourceUpdatedAt: string | null;
  sourceUrl: string;
  notes: string[];
};

export async function getMunicipalHouseMarket(municipality: string): Promise<DataSection<MunicipalHouseMarket>> {
  const sourceUrl = `${SCB_ROOT}/tables/${MARKET_TABLE}/metadata?lang=sv`;
  try {
    const metadata = await scbJson<ScbMetadata>(sourceUrl);
    const municipalityCode = findMunicipalityCode(metadata, municipality);
    if (!municipalityCode) {
      return noData("SCB – officiell fastighetsprisstatistik", `SCB-tabellen innehåller inte kommunen "${municipality}". Ingen regional uppskattning har ersatt den saknade kommunen.`, "kommun");
    }

    const typeDimension = metadata.dimension.Fastighetstyp;
    const metricDimension = metadata.dimension.ContentsCode;
    const timeDimension = metadata.dimension.Tid;
    const regionDimension = metadata.dimension.Region;
    if (!typeDimension || !metricDimension || !timeDimension || !regionDimension) {
      throw new Error("SCB metadata schema changed: expected Region, Fastighetstyp, ContentsCode and Tid.");
    }

    const typeCode = categoryCodes(typeDimension).find(code =>
      /permanentbostad/i.test(typeDimension.category?.label?.[code] || "")
    );
    const priceCode = categoryCodes(metricDimension).find(code =>
      /köpeskilling, medelvärde/i.test(metricDimension.category?.label?.[code] || "")
    );
    const countCode = categoryCodes(metricDimension).find(code =>
      /^antal$/i.test(metricDimension.category?.label?.[code] || "")
    );
    if (!typeCode || !priceCode || !countCode) {
      throw new Error("SCB table does not expose the expected permanent-house price and transaction-count metrics.");
    }

    const years = categoryCodes(timeDimension).slice(-10);
    if (!years.length) return noData("SCB – officiell fastighetsprisstatistik", "SCB publicerade inga årsobservationer för tabellen.", "kommun");

    const params = new URLSearchParams({ lang: "sv" });
    params.set("valueCodes[Region]", municipalityCode);
    params.set("valueCodes[Fastighetstyp]", typeCode);
    params.set("valueCodes[ContentsCode]", `${priceCode},${countCode}`);
    params.set("valueCodes[Tid]", years.join(","));
    const dataUrl = `${SCB_ROOT}/tables/${MARKET_TABLE}/data?${params.toString()}`;
    const dataset = await scbJson<ScbDataset>(dataUrl);
    const ids = dataset.id || [];
    const sizes = dataset.size || [];
    const values = dataset.value || [];
    const dimensionIndex = (id: string) => ids.indexOf(id);
    const regionPos = dimensionIndex("Region");
    const typePos = dimensionIndex("Fastighetstyp");
    const metricPos = dimensionIndex("ContentsCode");
    const timePos = dimensionIndex("Tid");
    if ([regionPos, typePos, metricPos, timePos].some(pos => pos < 0)) {
      throw new Error("SCB data response did not contain the expected dimensions.");
    }
    const coords = [0, 0, 0, 0];
    const flatten = () => coords.reduce((index, coordinate, axis) => index * sizes[axis] + coordinate, 0);
    const metricCodes = categoryCodes(metricDimension);
    const observations = years.map((year, timeIndex) => {
      const readMetric = (code: string) => {
        coords[regionPos] = 0;
        coords[typePos] = 0;
        coords[metricPos] = metricCodes.indexOf(code);
        coords[timePos] = timeIndex;
        const raw = values[flatten()];
        if (raw === null || raw === undefined || raw === ".." || raw === "") return null;
        const number = Number(raw);
        return Number.isFinite(number) ? number : null;
      };
      const averageThousandSek = readMetric(priceCode);
      const transactions = readMetric(countCode);
      return {
        year,
        averageSalePriceSek: averageThousandSek === null ? null : Math.round(averageThousandSek * 1000),
        transactions: transactions === null ? null : Math.round(transactions),
      };
    }).filter(row => row.averageSalePriceSek !== null || row.transactions !== null);

    if (!observations.length) {
      return noData("SCB – officiell fastighetsprisstatistik", "SCB svarade, men inga publicerade observationer fanns för den valda kommunen och fastighetstypen.", "kommun");
    }

    const data: MunicipalHouseMarket = {
      table: MARKET_TABLE,
      tableTitle: metadata.label || "Försålda småhus efter kommun och fastighetstyp",
      municipality,
      municipalityCode,
      propertyType: { code: typeCode, label: typeDimension.category?.label?.[typeCode] || "Permanentbostad" },
      unit: "SEK per såld fastighet (SCB redovisar medelvärde i tusen SEK); antal transaktioner",
      observations,
      sourceUpdatedAt: metadata.updated || null,
      sourceUrl: MARKET_TABLE_PAGE,
      notes: [
        "Detta är SCB:s genomsnittliga köpeskilling för sålda permanenta småhus i kommunen, inte enskilda lagfarter eller en värdering av en viss bostad.",
        "SCB:s tabell har en övre gräns för köpeskillingar som ingår i beräkningen; se tabellens fotnoter.",
        "Kommunnivå är grövre än stadsdel eller kvarter. Lägenhetsrätter ingår inte i denna småhustabell.",
      ],
    };
    return section({
      status: "success",
      data,
      source: ["SCB PxWebApi v2", sourceUrl, dataUrl, MARKET_TABLE_PAGE],
      geographicLevel: "kommun",
      period: `${observations[0].year}–${observations[observations.length - 1].year}`,
      note: "Genomsnittlig köpeskilling och antal sålda permanenta småhus från SCB. Inte ett adress- eller kvarterspris.",
    });
  } catch (error) {
    return section<MunicipalHouseMarket>({
      status: "error",
      data: null,
      source: ["SCB PxWebApi v2", sourceUrl, MARKET_TABLE_PAGE],
      geographicLevel: "kommun",
      error: error instanceof Error ? error.message : "SCB-data kunde inte hämtas.",
    });
  }
}
