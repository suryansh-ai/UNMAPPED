import { z } from "zod";
import { createRouter, publicQuery, authedQuery } from "./middleware";
import { getDb } from "./queries/connection";
import {
  opportunities,
  opportunityMatches,
  userProfiles,
  extractedSkills,
  riskAssessments,
  datasets,
  datasetRows,
  type Opportunity,
  type ExtractedSkill,
} from "@db/schema";
import { eq, desc, and, like } from "drizzle-orm";

// ─── OPPORTUNITY MATCHING ENGINE ────────────────────────────────────────────
function calculateMatchScore(
  profileSkills: { rawSkill: string; taxonomyCode: string | null; confidence: number }[],
  opportunity: { requiredSkills: unknown; title: string; sector: string | null; entryFeasibility: typeof opportunities.$inferSelect.entryFeasibility; sectorGrowth: typeof opportunities.$inferSelect.sectorGrowth; yearsExperience: number | null },
  userExperience: number,
  riskLevel: string | null
): {
  matchScore: number;
  matchReasons: string[];
  skillGaps: string[];
  feasibilityScore: number;
  wageProjection: { current: string; potential: string; timeline: string };
} {
  const oppSkills = (opportunity.requiredSkills as string[]) ?? [];
  const matched: string[] = [];
  const gaps: string[] = [];

  for (const req of oppSkills) {
    const hasMatch = profileSkills.some(
      (s) =>
        s.rawSkill.toLowerCase().includes(req.toLowerCase()) ||
        req.toLowerCase().includes(s.rawSkill.toLowerCase()) ||
        (s.taxonomyCode && req.toLowerCase().includes(s.taxonomyCode.toLowerCase()))
    );
    if (hasMatch) matched.push(req);
    else gaps.push(req);
  }

  const skillScore = oppSkills.length > 0 ? matched.length / oppSkills.length : 0.5;
  const expScore = Math.min(userExperience / (opportunity.yearsExperience || 1), 1);
  const riskAdjustment = riskLevel === "critical" || riskLevel === "high" ? 0.8 : 1;

  const matchScore = Math.min(Math.round((skillScore * 0.5 + expScore * 0.3 + (opportunity.sectorGrowth === "fast_growing" ? 0.2 : 0.1)) * riskAdjustment * 100) / 100, 1);

  const matchReasons: string[] = [];
  if (matched.length > 0) matchReasons.push(`You have ${matched.length} matching skills: ${matched.slice(0, 3).join(", ")}`);
  if (opportunity.sectorGrowth === "growing" || opportunity.sectorGrowth === "fast_growing") matchReasons.push(`${opportunity.sector} is a growing sector in your region`);
  if (opportunity.entryFeasibility === "easy" || opportunity.entryFeasibility === "moderate") matchReasons.push("Entry requirements align with your profile");
  if (userExperience >= (opportunity.yearsExperience || 0)) matchReasons.push("Your experience level meets or exceeds requirements");

  const skillGaps = gaps.slice(0, 3);
  const feasibilityScore = Math.min(matchScore + (opportunity.entryFeasibility === "easy" ? 0.15 : 0), 1);

  const wageProjection = {
    current: "Based on market data",
    potential: opportunity.sectorGrowth === "fast_growing" ? "Above average growth expected" : "Stable outlook",
    timeline: opportunity.entryFeasibility === "easy" ? "1-3 months" : opportunity.entryFeasibility === "moderate" ? "3-6 months" : "6-12 months",
  };

  return { matchScore, matchReasons, skillGaps, feasibilityScore, wageProjection };
}

export const opportunityRouter = createRouter({
  // ─── LIST OPPORTUNITIES ────────────────────────────────────────────────────
  list: publicQuery
    .input(
      z
        .object({
          type: z.string().optional(),
          country: z.string().optional(),
          sector: z.string().optional(),
          limit: z.number().default(50),
        })
        .optional()
    )
    .query(async ({ input }) => {
      const db = getDb();
      const conditions = [eq(opportunities.isActive, true)];
      if (input?.type) conditions.push(eq(opportunities.type, input.type as typeof opportunities.$inferSelect.type));
      if (input?.country) conditions.push(eq(opportunities.country, input.country));
      if (input?.sector) conditions.push(like(opportunities.sector, `%${input.sector}%`));

      return db
        .select()
        .from(opportunities)
        .where(and(...conditions))
        .limit(input?.limit ?? 50)
        .orderBy(desc(opportunities.createdAt));
    }),

  // ─── MATCH OPPORTUNITIES FOR USER ───────────────────────────────────────────
  matchForUser: authedQuery.query(async ({ ctx }) => {
    const db = getDb();

    const profiles = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, ctx.user.id));
    if (!profiles[0]) return [];

    const profile = profiles[0];
    const skills = await db
      .select()
      .from(extractedSkills)
      .where(eq(extractedSkills.profileId, profile.id));

    const risks = await db
      .select()
      .from(riskAssessments)
      .where(eq(riskAssessments.profileId, profile.id));
    const riskLevel = risks[0]?.riskLevel ?? null;

    // Get opportunities for user's country or global
    const opps = await db
      .select()
      .from(opportunities)
      .where(
        and(
          eq(opportunities.isActive, true),
          profile.country ? eq(opportunities.country, profile.country) : undefined
        )
      )
      .limit(100);

    const matches = opps.map((opp: Opportunity) => {
      const match = calculateMatchScore(
        skills.map((s: ExtractedSkill) => ({ rawSkill: s.rawSkill, taxonomyCode: s.taxonomyCode, confidence: s.confidence ?? 0.5 })),
        opp,
        profile.yearsExperience ?? 0,
        riskLevel
      );
      return {
        opportunity: opp,
        ...match,
      };
    });

    // Sort by match score
    matches.sort((a: { matchScore: number }, b: { matchScore: number }) => b.matchScore - a.matchScore);

    // Save top matches
    const topMatches = matches.slice(0, 10);
    await db.delete(opportunityMatches).where(eq(opportunityMatches.profileId, profile.id));
    for (const m of topMatches) {
      await db.insert(opportunityMatches).values({
        profileId: profile.id,
        opportunityId: m.opportunity.id,
        matchScore: m.matchScore,
        matchReasons: m.matchReasons,
        skillGaps: m.skillGaps,
        feasibilityScore: m.feasibilityScore,
        wageProjection: m.wageProjection,
      });
    }

    return topMatches;
  }),

  // ─── GET SAVED MATCHES ─────────────────────────────────────────────────────
  getMatches: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const profiles = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, ctx.user.id));
    if (!profiles[0]) return [];

    const matches = await db
      .select()
      .from(opportunityMatches)
      .where(eq(opportunityMatches.profileId, profiles[0].id))
      .orderBy(desc(opportunityMatches.matchScore));

    return matches;
  }),

  // ─── UPDATE MATCH STATUS ───────────────────────────────────────────────────
  updateMatchStatus: authedQuery
    .input(z.object({ matchId: z.number(), status: z.enum(["suggested", "saved", "applied", "dismissed"]) }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db
        .update(opportunityMatches)
        .set({ status: input.status })
        .where(eq(opportunityMatches.id, input.matchId));
      return { success: true };
    }),

  // ─── CREATE OPPORTUNITY ────────────────────────────────────────────────────
  create: publicQuery
    .input(
      z.object({
        title: z.string(),
        description: z.string().optional(),
        type: z.enum(["job", "self_employment", "training", "apprenticeship"]),
        sector: z.string().optional(),
        occupationCode: z.string().optional(),
        wageMin: z.number().optional(),
        wageMax: z.number().optional(),
        wageCurrency: z.string().default("USD"),
        wagePeriod: z.enum(["hourly", "monthly", "annual"]).default("annual"),
        location: z.string().optional(),
        country: z.string().optional(),
        entryFeasibility: z.enum(["easy", "moderate", "hard", "very_hard"]).default("moderate"),
        sectorGrowth: z.enum(["declining", "stable", "growing", "fast_growing"]).default("stable"),
        requiredSkills: z.array(z.string()).optional(),
        requiredEducation: z.string().optional(),
        yearsExperience: z.number().default(0),
        datasetId: z.number().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(opportunities).values({
        ...input,
        requiredSkills: input.requiredSkills ?? null,
      });
      return { id: Number(result[0].insertId) };
    }),

  // ─── SYNC FROM DATASET ─────────────────────────────────────────────────────
  syncFromDataset: publicQuery
    .input(z.object({ datasetId: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      const ds = await db.select().from(datasets).where(eq(datasets.id, input.datasetId));
      if (!ds[0]) throw new Error("Dataset not found");

      const rows = await db.select().from(datasetRows).where(eq(datasetRows.datasetId, input.datasetId));
      let created = 0;

      for (const row of rows) {
        const data = row.rowData as Record<string, unknown>;
        try {
          await db.insert(opportunities).values({
            title: String(data.title ?? data.occupation_name ?? "Unnamed Opportunity"),
            description: String(data.description ?? ""),
            type: (data.type as typeof opportunities.$inferSelect.type) ?? "job",
            sector: String(data.sector ?? ""),
            occupationCode: String(data.occupation_code ?? ""),
            wageMin: data.wage_min ? Number(data.wage_min) : null,
            wageMax: data.wage_max ? Number(data.wage_max) : null,
            wageCurrency: String(data.wage_currency ?? "USD"),
            wagePeriod: (data.wage_period as typeof opportunities.$inferSelect.wagePeriod) ?? (data.wagePeriod as typeof opportunities.$inferSelect.wagePeriod) ?? "annual",
            location: String(data.location ?? ""),
            country: String(data.country ?? ds[0].country ?? ""),
            entryFeasibility: (data.entry_feasibility as typeof opportunities.$inferSelect.entryFeasibility) ?? "moderate",
            sectorGrowth: (data.sector_growth as typeof opportunities.$inferSelect.sectorGrowth) ?? "stable",
            requiredSkills: data.required_skills ? (Array.isArray(data.required_skills) ? data.required_skills : [String(data.required_skills)]) : null,
            requiredEducation: String(data.required_education ?? ""),
            yearsExperience: data.years_experience ? Number(data.years_experience) : 0,
            datasetId: input.datasetId,
          });
          created++;
        } catch {
          // Skip invalid rows
        }
      }

      return { created, total: rows.length };
    }),
});
