import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";

// World Bank API integration for real econometric data
const WORLDBANK_BASE = "https://api.worldbank.org/v2";

async function fetchWorldBankIndicator(country: string, indicator: string, date: string = "2020:2023") {
  try {
    const response = await fetch(
      `${WORLDBANK_BASE}/country/${country}/indicator/${indicator}?date=${date}&format=json&per_page=100`
    );
    if (!response.ok) return null;
    const data = await response.json();
    // World Bank returns [metadata, data] array
    return Array.isArray(data) && data.length > 1 ? data[1] : null;
  } catch {
    return null;
  }
}

// Key World Bank indicators for UNMAPPED
const INDICATORS = {
  // Labor market
  unemployment_youth: "SL.UEM.TOTL.ZS", // Unemployment, total (% of total labor force)
  unemployment_youth_female: "SL.UEM.TOTL.FE.ZS",
  employment_informal: "SL.ISV.IFRM.ZS", // Informal employment (% of total non-agricultural employment)
  wage_salaried: "SL.EMP.WORK.ZS", // Wage and salaried workers (% of total employment)

  // Education
  education_secondary: "SE.SEC.ENRR", // School enrollment, secondary (% net)
  education_tertiary: "SE.TER.ENRR", // School enrollment, tertiary (% gross)
  literacy_youth: "SE.ADT.1524T.ZS", // Literacy rate, youth total (% of people ages 15-24)

  // Economic
  gdp_per_capita: "NY.GDP.PCAP.CD", // GDP per capita (current US$)
  gdp_growth: "NY.GDP.MKTP.KD.ZG", // GDP growth (annual %)
  poverty_190: "SI.POV.DDAY", // Poverty headcount ratio at $1.90 a day (% of population)

  // Gender
  female_labor_force: "SL.TLF.TOTL.FE.ZS", // Female labor force participation rate
};

const COUNTRY_CODES: Record<string, string> = {
  kenya: "KEN",
  india: "IND",
  nigeria: "NGA",
  brazil: "BRA",
  ghana: "GHA",
  global: "WLD",
};

export const worldbankRouter = createRouter({
  // Get labor market indicators for a country
  laborMarket: publicQuery
    .input(z.object({ country: z.string().default("global") }))
    .query(async ({ input }) => {
      const code = COUNTRY_CODES[input.country] ?? "WLD";

      const [unemployment, informal, wageSalaried, gdpPerCapita] = await Promise.all([
        fetchWorldBankIndicator(code, INDICATORS.unemployment_youth, "2020:2023"),
        fetchWorldBankIndicator(code, INDICATORS.employment_informal, "2020:2023"),
        fetchWorldBankIndicator(code, INDICATORS.wage_salaried, "2020:2023"),
        fetchWorldBankIndicator(code, INDICATORS.gdp_per_capita, "2020:2023"),
      ]);

      return {
        country: input.country,
        countryCode: code,
        unemployment: unemployment?.[0]?.value ?? null,
        informalEmployment: informal?.[0]?.value ?? null,
        wageSalaried: wageSalaried?.[0]?.value ?? null,
        gdpPerCapita: gdpPerCapita?.[0]?.value ?? null,
        year: unemployment?.[0]?.date ?? "2023",
        sources: ["World Bank WDI", "ILO ILOSTAT"],
      };
    }),

  // Get education indicators
  education: publicQuery
    .input(z.object({ country: z.string().default("global") }))
    .query(async ({ input }) => {
      const code = COUNTRY_CODES[input.country] ?? "WLD";

      const [secondary, tertiary, literacy] = await Promise.all([
        fetchWorldBankIndicator(code, INDICATORS.education_secondary, "2020:2023"),
        fetchWorldBankIndicator(code, INDICATORS.education_tertiary, "2020:2023"),
        fetchWorldBankIndicator(code, INDICATORS.literacy_youth, "2020:2023"),
      ]);

      return {
        country: input.country,
        countryCode: code,
        secondaryEnrollment: secondary?.[0]?.value ?? null,
        tertiaryEnrollment: tertiary?.[0]?.value ?? null,
        youthLiteracy: literacy?.[0]?.value ?? null,
        year: secondary?.[0]?.date ?? "2023",
        sources: ["World Bank WDI", "UNESCO Institute for Statistics"],
      };
    }),

  // Get poverty and economic indicators
  economic: publicQuery
    .input(z.object({ country: z.string().default("global") }))
    .query(async ({ input }) => {
      const code = COUNTRY_CODES[input.country] ?? "WLD";

      const [poverty, gdpGrowth, femaleLabor] = await Promise.all([
        fetchWorldBankIndicator(code, INDICATORS.poverty_190, "2020:2023"),
        fetchWorldBankIndicator(code, INDICATORS.gdp_growth, "2020:2023"),
        fetchWorldBankIndicator(code, INDICATORS.female_labor_force, "2020:2023"),
      ]);

      return {
        country: input.country,
        countryCode: code,
        povertyRate: poverty?.[0]?.value ?? null,
        gdpGrowth: gdpGrowth?.[0]?.value ?? null,
        femaleLaborForce: femaleLabor?.[0]?.value ?? null,
        year: poverty?.[0]?.date ?? "2023",
        sources: ["World Bank WDI", "World Bank Global Labor Database"],
      };
    }),

  // Get all indicators at once
  allIndicators: publicQuery
    .input(z.object({ country: z.string().default("global") }))
    .query(async ({ input }) => {
      const code = COUNTRY_CODES[input.country] ?? "WLD";

      const [
        unemployment,
        informal,
        wageSalaried,
        gdpPerCapita,
        secondary,
        literacy,
        poverty,
        gdpGrowth,
      ] = await Promise.all([
        fetchWorldBankIndicator(code, INDICATORS.unemployment_youth, "2020:2023"),
        fetchWorldBankIndicator(code, INDICATORS.employment_informal, "2020:2023"),
        fetchWorldBankIndicator(code, INDICATORS.wage_salaried, "2020:2023"),
        fetchWorldBankIndicator(code, INDICATORS.gdp_per_capita, "2020:2023"),
        fetchWorldBankIndicator(code, INDICATORS.education_secondary, "2020:2023"),
        fetchWorldBankIndicator(code, INDICATORS.literacy_youth, "2020:2023"),
        fetchWorldBankIndicator(code, INDICATORS.poverty_190, "2020:2023"),
        fetchWorldBankIndicator(code, INDICATORS.gdp_growth, "2020:2023"),
      ]);

      return {
        country: input.country,
        countryCode: code,
        laborMarket: {
          unemployment: unemployment?.[0]?.value ?? null,
          informalEmployment: informal?.[0]?.value ?? null,
          wageSalaried: wageSalaried?.[0]?.value ?? null,
        },
        education: {
          secondaryEnrollment: secondary?.[0]?.value ?? null,
          youthLiteracy: literacy?.[0]?.value ?? null,
        },
        economic: {
          gdpPerCapita: gdpPerCapita?.[0]?.value ?? null,
          gdpGrowth: gdpGrowth?.[0]?.value ?? null,
          povertyRate: poverty?.[0]?.value ?? null,
        },
        year: unemployment?.[0]?.date ?? "2023",
        sources: ["World Bank WDI", "ILO ILOSTAT", "UNESCO Institute for Statistics"],
      };
    }),
});

