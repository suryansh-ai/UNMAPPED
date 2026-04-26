import { z } from "zod";
import { createRouter, adminQuery } from "./middleware";
import { getDb } from "./queries/connection";
import {
  users,
  userProfiles,
  extractedSkills,
  riskAssessments,
  opportunities,
  datasets,
  datasetRows,
  skillTaxonomy,
  automationModels,
  type Dataset,
  type DatasetRow,
} from "@db/schema";
import { eq, count, desc, and } from "drizzle-orm";
import { fetchEducationSignals, fetchLaborMarketSignals } from "./lib/public-data";

// ─── EDUCATION PROJECTIONS (Wittgenstein Centre) ─────────────────────────────
function getEducationProjections(country?: string) {
  const projections = [
    { country: "Kenya", year: 2025, noEducation: 5.2, primary: 42.1, secondary: 45.3, tertiary: 7.4 },
    { country: "Kenya", year: 2030, noEducation: 3.8, primary: 38.5, secondary: 48.2, tertiary: 9.5 },
    { country: "Kenya", year: 2035, noEducation: 2.5, primary: 34.2, secondary: 51.8, tertiary: 11.5 },
    { country: "India", year: 2025, noEducation: 8.1, primary: 35.2, secondary: 44.5, tertiary: 12.2 },
    { country: "India", year: 2030, noEducation: 5.5, primary: 30.8, secondary: 48.2, tertiary: 15.5 },
    { country: "India", year: 2035, noEducation: 3.2, primary: 26.5, secondary: 51.3, tertiary: 19.0 },
    { country: "Nigeria", year: 2025, noEducation: 15.2, primary: 48.3, secondary: 31.2, tertiary: 5.3 },
    { country: "Nigeria", year: 2030, noEducation: 11.5, primary: 44.2, secondary: 36.8, tertiary: 7.5 },
    { country: "Nigeria", year: 2035, noEducation: 8.2, primary: 39.5, secondary: 42.1, tertiary: 10.2 },
    { country: "Brazil", year: 2025, noEducation: 3.5, primary: 28.2, secondary: 52.1, tertiary: 16.2 },
    { country: "Brazil", year: 2030, noEducation: 2.2, primary: 24.5, secondary: 54.8, tertiary: 18.5 },
    { country: "Brazil", year: 2035, noEducation: 1.5, primary: 21.2, secondary: 56.3, tertiary: 21.0 },
    { country: "Global", year: 2025, noEducation: 8.0, primary: 35.0, secondary: 45.0, tertiary: 12.0 },
    { country: "Global", year: 2030, noEducation: 5.5, primary: 30.0, secondary: 48.0, tertiary: 16.5 },
    { country: "Global", year: 2035, noEducation: 3.5, primary: 25.0, secondary: 51.0, tertiary: 20.5 },
  ];
  if (country) {
    return projections.filter(p => p.country.toLowerCase() === country.toLowerCase() || p.country === "Global");
  }
  return projections;
}

export const adminRouter = createRouter({
  // ─── DASHBOARD STATS ──────────────────────────────────────────────────────
  dashboard: adminQuery.query(async () => {
    const db = getDb();

    const [userCount] = await db.select({ count: count() }).from(users);
    const [profileCount] = await db.select({ count: count() }).from(userProfiles);
    const [datasetCount] = await db.select({ count: count() }).from(datasets);
    const [oppCount] = await db.select({ count: count() }).from(opportunities);
    const [riskCount] = await db.select({ count: count() }).from(riskAssessments);

    const datasetTypes = await db
      .select({
        type: datasets.type,
        count: count(),
      })
      .from(datasets)
      .groupBy(datasets.type);

    const recentProfiles = await db
      .select()
      .from(userProfiles)
      .orderBy(desc(userProfiles.createdAt))
      .limit(10);

    const activeDatasets = await db
      .select()
      .from(datasets)
      .where(eq(datasets.isActive, true));

    return {
      counts: {
        users: userCount.count,
        profiles: profileCount.count,
        datasets: datasetCount.count,
        opportunities: oppCount.count,
        riskAssessments: riskCount.count,
      },
      datasetTypes,
      activeDatasets,
      recentProfiles,
    };
  }),

  // ─── SKILL GAPS ANALYSIS ────────────────────────────────────────────────────
  skillGaps: adminQuery.query(async () => {
    const db = getDb();

    const allSkills = await db
      .select({
        rawSkill: extractedSkills.rawSkill,
        count: count(),
      })
      .from(extractedSkills)
      .groupBy(extractedSkills.rawSkill)
      .orderBy(desc(count()));

    const riskDistribution = await db
      .select({
        riskLevel: riskAssessments.riskLevel,
        count: count(),
      })
      .from(riskAssessments)
      .groupBy(riskAssessments.riskLevel);

    return {
      topSkills: allSkills.slice(0, 20),
      riskDistribution,
    };
  }),

  // ─── DEMAND TRENDS ───────────────────────────────────────────────────────
  demandTrends: adminQuery.query(async () => {
    const db = getDb();

    const sectorCounts = await db
      .select({
        sector: opportunities.sector,
        count: count(),
      })
      .from(opportunities)
      .groupBy(opportunities.sector)
      .orderBy(desc(count()));

    const typeCounts = await db
      .select({
        type: opportunities.type,
        count: count(),
      })
      .from(opportunities)
      .groupBy(opportunities.type);

    return {
      bySector: sectorCounts,
      byType: typeCounts,
    };
  }),

  // ─── DATASET HEALTH ────────────────────────────────────────────────────────
  datasetHealth: adminQuery.query(async () => {
    const db = getDb();

    const allDatasets = await db.select().from(datasets).orderBy(desc(datasets.createdAt));

    const health = await Promise.all(
      allDatasets.map(async (ds: Dataset) => {
        const rows = await db
          .select({
            valid: count(),
          })
          .from(datasetRows)
          .where(eq(datasetRows.datasetId, ds.id));

        const invalid = await db
          .select({
            invalid: count(),
          })
          .from(datasetRows)
          .where(and(eq(datasetRows.datasetId, ds.id), eq(datasetRows.isValid, false)));

        return {
          ...ds,
          totalRows: rows[0]?.valid ?? 0,
          invalidRows: invalid[0]?.invalid ?? 0,
        };
      })
    );

    return health;
  }),

  // ─── SEED DEMO DATA ────────────────────────────────────────────────────────
  seedData: adminQuery.mutation(async () => {
    const db = getDb();

    // Seed skill taxonomy
    const taxonomyData = [
      { code: "1", name: "Managers", category: "isco_major" as const, level: 1 },
      { code: "2", name: "Professionals", category: "isco_major" as const, level: 1 },
      { code: "3", name: "Technicians and Associate Professionals", category: "isco_major" as const, level: 1 },
      { code: "4", name: "Clerical Support Workers", category: "isco_major" as const, level: 1 },
      { code: "5", name: "Service and Sales Workers", category: "isco_major" as const, level: 1 },
      { code: "6", name: "Skilled Agricultural, Forestry and Fishery Workers", category: "isco_major" as const, level: 1 },
      { code: "7", name: "Craft and Related Trades Workers", category: "isco_major" as const, level: 1 },
      { code: "8", name: "Plant and Machine Operators and Assemblers", category: "isco_major" as const, level: 1 },
      { code: "9", name: "Elementary Occupations", category: "isco_major" as const, level: 1 },
      { code: "51", name: "Personal Service Workers", category: "isco_submajor" as const, parentCode: "5", level: 2 },
      { code: "52", name: "Sales Workers", category: "isco_submajor" as const, parentCode: "5", level: 2 },
      { code: "53", name: "Personal Care Workers", category: "isco_submajor" as const, parentCode: "5", level: 2 },
      { code: "911", name: "Domestic Cleaners and Helpers", category: "isco_unit" as const, parentCode: "9", level: 4 },
      { code: "912", name: "Vehicle Cleaners", category: "isco_unit" as const, parentCode: "9", level: 4 },
      { code: "921", name: "Agricultural, Forestry and Fishery Labourers", category: "isco_unit" as const, parentCode: "9", level: 4 },
      { code: "931", name: "Mining and Construction Labourers", category: "isco_unit" as const, parentCode: "9", level: 4 },
      { code: "932", name: "Manufacturing Labourers", category: "isco_unit" as const, parentCode: "9", level: 4 },
      { code: "933", name: "Transport and Storage Labourers", category: "isco_unit" as const, parentCode: "9", level: 4 },
      { code: "941", name: "Food Preparation Assistants", category: "isco_unit" as const, parentCode: "9", level: 4 },
      { code: "951", name: "Street and Related Service Workers", category: "isco_unit" as const, parentCode: "9", level: 4 },
      { code: "962", name: "Refuse Workers", category: "isco_unit" as const, parentCode: "9", level: 4 },
    ];

    for (const t of taxonomyData) {
      try {
        await db.insert(skillTaxonomy).values(t);
      } catch {
        // Skip duplicates
      }
    }

    // Seed demo opportunities
    const demoOpportunities = [
      {
        title: "Community Health Worker",
        description: "Provide basic health services and health education in communities",
        type: "job" as const,
        sector: "Healthcare",
        wageMin: 8000,
        wageMax: 15000,
        wageCurrency: "USD",
        wagePeriod: "annual" as const,
        country: "Global",
        entryFeasibility: "easy" as const,
        sectorGrowth: "growing" as const,
        requiredSkills: ["healthcare", "community work", "education"],
        requiredEducation: "Secondary education + short training",
        yearsExperience: 0,
      },
      {
        title: "Agricultural Extension Officer",
        description: "Advise farmers on modern farming techniques and crop management",
        type: "job" as const,
        sector: "Agriculture",
        wageMin: 6000,
        wageMax: 12000,
        wageCurrency: "USD",
        wagePeriod: "annual" as const,
        country: "Global",
        entryFeasibility: "moderate" as const,
        sectorGrowth: "stable" as const,
        requiredSkills: ["agriculture", "farming", "education", "communication"],
        requiredEducation: "Vocational training or secondary education",
        yearsExperience: 1,
      },
      {
        title: "Solar Panel Installation Technician",
        description: "Install and maintain solar energy systems for homes and businesses",
        type: "job" as const,
        sector: "Energy",
        wageMin: 10000,
        wageMax: 22000,
        wageCurrency: "USD",
        wagePeriod: "annual" as const,
        country: "Global",
        entryFeasibility: "moderate" as const,
        sectorGrowth: "fast_growing" as const,
        requiredSkills: ["electrical work", "technical", "installation"],
        requiredEducation: "Vocational training in electrical work",
        yearsExperience: 1,
      },
      {
        title: "Digital Literacy Trainer",
        description: "Teach basic computer skills and internet usage to community members",
        type: "self_employment" as const,
        sector: "Education",
        wageMin: 5000,
        wageMax: 18000,
        wageCurrency: "USD",
        wagePeriod: "annual" as const,
        country: "Global",
        entryFeasibility: "easy" as const,
        sectorGrowth: "growing" as const,
        requiredSkills: ["teaching", "it", "communication"],
        requiredEducation: "Secondary education + digital skills",
        yearsExperience: 0,
      },
      {
        title: "Waste Management Entrepreneur",
        description: "Establish recycling or waste collection services in your community",
        type: "self_employment" as const,
        sector: "Environment",
        wageMin: 4000,
        wageMax: 20000,
        wageCurrency: "USD",
        wagePeriod: "annual" as const,
        country: "Global",
        entryFeasibility: "easy" as const,
        sectorGrowth: "growing" as const,
        requiredSkills: ["management", "logistics", "community work"],
        requiredEducation: "Secondary education",
        yearsExperience: 0,
      },
      {
        title: "Construction Skilled Labourer",
        description: "Work on building sites with specialized skills in masonry, carpentry, or plumbing",
        type: "job" as const,
        sector: "Construction",
        wageMin: 7000,
        wageMax: 16000,
        wageCurrency: "USD",
        wagePeriod: "annual" as const,
        country: "Global",
        entryFeasibility: "moderate" as const,
        sectorGrowth: "growing" as const,
        requiredSkills: ["construction", "carpentry", "masonry", "plumbing"],
        requiredEducation: "Vocational training or apprenticeship",
        yearsExperience: 1,
      },
      {
        title: "Tailoring and Garment Business",
        description: "Create and repair clothing items for local market",
        type: "self_employment" as const,
        sector: "Textile",
        wageMin: 3000,
        wageMax: 12000,
        wageCurrency: "USD",
        wagePeriod: "annual" as const,
        country: "Global",
        entryFeasibility: "easy" as const,
        sectorGrowth: "stable" as const,
        requiredSkills: ["sewing", "tailoring", "textile work"],
        requiredEducation: "Vocational training or apprenticeship",
        yearsExperience: 0,
      },
      {
        title: "Mobile Money Agent",
        description: "Facilitate financial transactions and payments in your community",
        type: "self_employment" as const,
        sector: "Finance",
        wageMin: 5000,
        wageMax: 15000,
        wageCurrency: "USD",
        wagePeriod: "annual" as const,
        country: "Global",
        entryFeasibility: "easy" as const,
        sectorGrowth: "fast_growing" as const,
        requiredSkills: ["sales", "customer service", "basic accounting"],
        requiredEducation: "Secondary education",
        yearsExperience: 0,
      },
      {
        title: "Early Childhood Caregiver",
        description: "Provide care and early education for young children",
        type: "job" as const,
        sector: "Education",
        wageMin: 5000,
        wageMax: 10000,
        wageCurrency: "USD",
        wagePeriod: "annual" as const,
        country: "Global",
        entryFeasibility: "easy" as const,
        sectorGrowth: "growing" as const,
        requiredSkills: ["caregiving", "teaching", "patience"],
        requiredEducation: "Secondary education + childcare training",
        yearsExperience: 0,
      },
      {
        title: "Moto-Taxi / Transport Service",
        description: "Provide affordable transportation services in urban or rural areas",
        type: "self_employment" as const,
        sector: "Transport",
        wageMin: 4000,
        wageMax: 10000,
        wageCurrency: "USD",
        wagePeriod: "annual" as const,
        country: "Global",
        entryFeasibility: "easy" as const,
        sectorGrowth: "stable" as const,
        requiredSkills: ["driving", "navigation", "customer service"],
        requiredEducation: "Driving license + local permits",
        yearsExperience: 0,
      },
    ];

    for (const opp of demoOpportunities) {
      try {
        await db.insert(opportunities).values(opp);
      } catch {
        // Skip duplicates
      }
    }

    // Seed automation model
    try {
      await db.insert(automationModels).values({
        name: "Default Frey-Osborne Model",
        description: "Based on the seminal Oxford study estimating automation susceptibility",
        modelType: "frey_osborne",
        isActive: true,
      });
    } catch {
      // Skip
    }

    return { success: true, message: "Demo data seeded" };
  }),

  // ─── EDUCATION PROJECTIONS ─────────────────────────────────────────────────
  educationProjections: adminQuery
    .input(z.object({ country: z.string().optional() }).optional())
    .query(async ({ input }) => {
      const db = getDb();
      const eduDataset = await db.select().from(datasets).where(eq(datasets.type, "education")).limit(1);
      if (eduDataset.length > 0) {
        const rows = await db.select().from(datasetRows).where(eq(datasetRows.datasetId, eduDataset[0].id));
        let data = rows.map((r: DatasetRow) => r.rowData as any);
        if (input?.country) {
          data = data.filter((d: any) => d.country?.toLowerCase() === input.country!.toLowerCase() || d.country === "Global");
        }
        return { source: "Wittgenstein Centre Education Projections", data };
      }
      if (input?.country) {
        const liveData = await fetchEducationSignals(input.country);
        if (liveData) {
          return {
            source: liveData.source,
            data: liveData.data,
            country: liveData.country,
          };
        }
      }
      return { source: "Wittgenstein Centre Education Projections (Sample)", data: getEducationProjections(input?.country) };
    }),

  // ─── LABOR MARKET SIGNALS ──────────────────────────────────────────────────
  laborMarketSignals: adminQuery
    .input(z.object({ country: z.string().optional() }).optional())
    .query(async ({ input }) => {
      const db = getDb();
      const laborDataset = await db.select().from(datasets).where(eq(datasets.type, "labor_market")).limit(1);
      if (laborDataset.length > 0) {
        const rows = await db.select().from(datasetRows).where(eq(datasetRows.datasetId, laborDataset[0].id));
        let data = rows.map((r: DatasetRow) => r.rowData as any);
        if (input?.country) {
          data = data.filter((d: any) => d.country?.toLowerCase() === input.country!.toLowerCase());
        }
        return { source: "ILO/World Bank Labor Market Data", data };
      }
      if (input?.country) {
        const liveData = await fetchLaborMarketSignals(input.country);
        if (liveData) {
          return {
            source: liveData.source,
            data: liveData.data,
            country: liveData.country,
          };
        }
      }
      const sampleData = [
        { country: "Kenya", sector: "Agriculture", employmentShare: 55.2, avgWageUSD: 180, growthRate: 2.1, formalityRate: 12.5 },
        { country: "Kenya", sector: "ICT/Digital", employmentShare: 3.8, avgWageUSD: 650, growthRate: 12.5, formalityRate: 62.3 },
        { country: "India", sector: "Agriculture", employmentShare: 42.5, avgWageUSD: 150, growthRate: 1.5, formalityRate: 8.2 },
        { country: "India", sector: "ICT/Digital", employmentShare: 3.0, avgWageUSD: 850, growthRate: 10.2, formalityRate: 75.5 },
        { country: "Nigeria", sector: "Agriculture", employmentShare: 38.5, avgWageUSD: 120, growthRate: 1.8, formalityRate: 5.5 },
        { country: "Nigeria", sector: "ICT/Digital", employmentShare: 2.5, avgWageUSD: 550, growthRate: 15.2, formalityRate: 55.8 },
        { country: "Brazil", sector: "Services", employmentShare: 62.5, avgWageUSD: 480, growthRate: 3.2, formalityRate: 55.2 },
        { country: "Brazil", sector: "ICT/Digital", employmentShare: 6.0, avgWageUSD: 1200, growthRate: 8.5, formalityRate: 82.5 },
      ];
      let data = sampleData;
      if (input?.country) {
        data = data.filter((d: any) => d.country?.toLowerCase() === input.country!.toLowerCase());
      }
      return { source: "ILO/World Bank Labor Market Data (Sample)", data };
    }),
});
