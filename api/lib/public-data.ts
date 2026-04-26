type CountryProfile = {
  name: string;
  officialName: string;
  iso2: string;
  iso3: string;
  region: string;
  subregion: string;
  population: number;
  capital: string | null;
  languages: string[];
  currencies: string[];
  flag: string | null;
  mapUrl: string | null;
};

type WorldBankSeriesPoint = {
  year: number;
  value: number | null;
};

type EducationSignalRow = {
  country: string;
  year: number;
  noEducation: number;
  primary: number;
  secondary: number;
  tertiary: number;
};

type LaborSignalRow = {
  country: string;
  sector: string;
  employmentShare: number;
  avgWageUSD: number;
  growthRate: number;
  formalityRate: number;
};

type ResourceCatalogEntry = {
  name: string;
  url: string;
  description: string;
  license: string;
  usedFor: string[];
};

const WORLD_BANK = "https://api.worldbank.org/v2";
const REST_COUNTRIES = "https://restcountries.com/v3.1";

const RESOURCE_CATALOG: ResourceCatalogEntry[] = [
  {
    name: "World Bank Open Data",
    url: "https://data.worldbank.org/",
    description: "Free country indicators for education, labor, population, and GDP.",
    license: "Open data",
    usedFor: ["education snapshots", "labor market proxies", "country metadata"],
  },
  {
    name: "REST Countries",
    url: "https://restcountries.com/",
    description: "Free country metadata API for names, flags, regions, and ISO codes.",
    license: "MIT",
    usedFor: ["country profiles", "ISO code resolution"],
  },
  {
    name: "OpenAlex",
    url: "https://openalex.org/",
    description: "Open catalog of research and institutions for future education mapping.",
    license: "CC0",
    usedFor: ["research and education enrichment"],
  },
  {
    name: "UN Data",
    url: "https://data.un.org/",
    description: "Open UN statistics that can enrich country and development dashboards.",
    license: "Open data",
    usedFor: ["country development indicators"],
  },
];

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

async function fetchJson<T>(url: string, timeoutMs = 10000): Promise<T | null> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

export function getResourceCatalog() {
  return RESOURCE_CATALOG;
}

export async function resolveCountryProfile(country: string): Promise<CountryProfile | null> {
  const normalized = country.trim();
  if (!normalized || normalized.toLowerCase() === "global") {
    return null;
  }

  const data = await fetchJson<Array<Record<string, any>>>(
    `${REST_COUNTRIES}/name/${encodeURIComponent(normalized)}?fields=name,cca2,cca3,region,subregion,population,capital,languages,currencies,flags,maps`,
  );

  const record = data?.[0];
  if (!record?.cca3) {
    return null;
  }

  return {
    name: String(record.name?.common ?? normalized),
    officialName: String(record.name?.official ?? record.name?.common ?? normalized),
    iso2: String(record.cca2 ?? ""),
    iso3: String(record.cca3),
    region: String(record.region ?? "Global"),
    subregion: String(record.subregion ?? ""),
    population: Number(record.population ?? 0),
    capital: Array.isArray(record.capital) ? String(record.capital[0] ?? "") || null : null,
    languages: Object.values(record.languages ?? {}).map((value) => String(value)),
    currencies: Object.values(record.currencies ?? {}).map((value) =>
      String((value as { name?: string }).name ?? value),
    ),
    flag: typeof record.flags?.svg === "string" ? record.flags.svg : null,
    mapUrl: typeof record.maps?.googleMaps === "string" ? record.maps.googleMaps : null,
  };
}

async function getWorldBankSeries(countryCode: string, indicator: string, perPage = 8) {
  const payload = await fetchJson<[unknown, Array<{ date?: string; value?: number | null }>]> (
    `${WORLD_BANK}/country/${encodeURIComponent(countryCode)}/indicator/${indicator}?format=json&per_page=${perPage}&mrnev=1`,
  );

  const rows = Array.isArray(payload) ? payload[1] ?? [] : [];
  return rows
    .map((item) => ({ year: Number(item.date ?? 0), value: item.value ?? null }))
    .filter((item) => Number.isFinite(item.year) && item.year > 0)
    .sort((left, right) => left.year - right.year);
}

async function getWorldBankLatestValue(countryCode: string, indicator: string) {
  const series = await getWorldBankSeries(countryCode, indicator, 5);
  return series.at(-1) ?? null;
}

function buildEducationSignals(countryName: string, series: {
  primary: WorldBankSeriesPoint[];
  secondary: WorldBankSeriesPoint[];
  tertiary: WorldBankSeriesPoint[];
}) {
  const years = Array.from(
    new Set([
      ...series.primary.map((item) => item.year),
      ...series.secondary.map((item) => item.year),
      ...series.tertiary.map((item) => item.year),
    ]),
  ).sort((left, right) => left - right);

  return years.map((year) => {
    const primary = series.primary.find((item) => item.year === year)?.value ?? 0;
    const secondary = series.secondary.find((item) => item.year === year)?.value ?? 0;
    const tertiary = series.tertiary.find((item) => item.year === year)?.value ?? 0;

    return {
      country: countryName,
      year,
      noEducation: clamp(100 - primary, 0, 100),
      primary,
      secondary,
      tertiary,
    } satisfies EducationSignalRow;
  });
}

function growthRateFromSeries(series: WorldBankSeriesPoint[]) {
  const recent = series.filter((item) => typeof item.value === "number").slice(-2);
  if (recent.length < 2) return 0;
  const [previous, latest] = recent;
  if (!previous.value || previous.value === 0 || !latest.value) return 0;
  return Number((((latest.value - previous.value) / previous.value) * 100).toFixed(1));
}

export async function fetchEducationSignals(country: string) {
  const profile = await resolveCountryProfile(country);
  if (!profile) {
    return null;
  }

  const [primary, secondary, tertiary] = await Promise.all([
    getWorldBankSeries(profile.iso3, "SE.PRM.ENRR"),
    getWorldBankSeries(profile.iso3, "SE.SEC.ENRR"),
    getWorldBankSeries(profile.iso3, "SE.TER.ENRR"),
  ]);

  const data = buildEducationSignals(profile.name, {
    primary,
    secondary,
    tertiary,
  });

  return {
    source: "World Bank Open Data + REST Countries",
    country: profile,
    data,
  };
}

export async function fetchLaborMarketSignals(country: string) {
  const profile = await resolveCountryProfile(country);
  if (!profile) {
    return null;
  }

  const [agriculture, industry, services, unemployment, laborForce, gdpPerCapita] = await Promise.all([
    getWorldBankLatestValue(profile.iso3, "SL.AGR.EMPL.ZS"),
    getWorldBankLatestValue(profile.iso3, "SL.IND.EMPL.ZS"),
    getWorldBankLatestValue(profile.iso3, "SL.SRV.EMPL.ZS"),
    getWorldBankLatestValue(profile.iso3, "SL.UEM.TOTL.ZS"),
    getWorldBankLatestValue(profile.iso3, "SL.TLF.CACT.ZS"),
    getWorldBankLatestValue(profile.iso3, "NY.GDP.PCAP.CD"),
  ]);

  const latestGrowth = growthRateFromSeries(
    await getWorldBankSeries(profile.iso3, "NY.GDP.PCAP.CD", 8),
  );

  const baselineWage = Math.max(Number(gdpPerCapita?.value ?? 0), 0);
  const formalityProxy = clamp(100 - Number(unemployment?.value ?? 0), 0, 100);

  const data: LaborSignalRow[] = [
    {
      country: profile.name,
      sector: "Agriculture",
      employmentShare: Number(agriculture?.value ?? 0),
      avgWageUSD: Math.round(baselineWage * 0.28),
      growthRate: latestGrowth,
      formalityRate: formalityProxy,
    },
    {
      country: profile.name,
      sector: "Industry",
      employmentShare: Number(industry?.value ?? 0),
      avgWageUSD: Math.round(baselineWage * 0.62),
      growthRate: latestGrowth,
      formalityRate: formalityProxy,
    },
    {
      country: profile.name,
      sector: "Services",
      employmentShare: Number(services?.value ?? 0),
      avgWageUSD: Math.round(baselineWage * 0.82),
      growthRate: latestGrowth,
      formalityRate: formalityProxy,
    },
    {
      country: profile.name,
      sector: "Labor Force",
      employmentShare: Number(laborForce?.value ?? 0),
      avgWageUSD: Math.round(baselineWage),
      growthRate: latestGrowth,
      formalityRate: formalityProxy,
    },
  ];

  return {
    source: "World Bank Open Data + REST Countries",
    country: profile,
    data,
  };
}
