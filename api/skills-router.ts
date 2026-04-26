import { z } from "zod";
import { createRouter, publicQuery, authedQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { userProfiles, extractedSkills, skillTaxonomy } from "@db/schema";
import { eq, like, desc } from "drizzle-orm";

// ─── NLP SKILLS EXTRACTION (local implementation) ────────────────────────────
function extractSkillsFromText(text: string): { skill: string; confidence: number; explanation: string }[] {
  const lower = text.toLowerCase();
  const found: { skill: string; confidence: number; explanation: string }[] = [];

  // Common skill keywords and patterns
  const skillPatterns = [
    { regex: /\b(agriculture|farming|crop|cultivation|harvest)\b/gi, skill: "Agriculture & Farming", category: "isco_unit" },
    { regex: /\b(construction|building|carpentry|masonry|plumbing)\b/gi, skill: "Construction & Building", category: "isco_unit" },
    { regex: /\b(cooking|culinary|food preparation|baking)\b/gi, skill: "Food Preparation & Cooking", category: "isco_unit" },
    { regex: /\b(sewing|tailoring|textile|weaving|embroidery)\b/gi, skill: "Textile & Garment Work", category: "isco_unit" },
    { regex: /\b(driving|transport|delivery|logistics)\b/gi, skill: "Transport & Logistics", category: "isco_unit" },
    { regex: /\b(sales|retail|marketing|customer service)\b/gi, skill: "Sales & Customer Service", category: "isco_unit" },
    { regex: /\b(cleaning|maintenance|housekeeping)\b/gi, skill: "Cleaning & Maintenance", category: "isco_unit" },
    { regex: /\b(security|guarding|protection)\b/gi, skill: "Security Services", category: "isco_unit" },
    { regex: /\b(teaching|tutoring|education|training)\b/gi, skill: "Education & Training", category: "isco_unit" },
    { regex: /\b(healthcare|nursing|caregiving|first aid)\b/gi, skill: "Healthcare & Caregiving", category: "isco_unit" },
    { regex: /\b(coding|programming|software|it|computer|web development)\b/gi, skill: "Information Technology", category: "isco_unit" },
    { regex: /\b(accounting|bookkeeping|finance|budgeting)\b/gi, skill: "Finance & Accounting", category: "isco_unit" },
    { regex: /\b(management|supervision|leadership|coordination)\b/gi, skill: "Management & Supervision", category: "isco_unit" },
    { regex: /\b(welding|metalwork|machinery|repair|mechanic)\b/gi, skill: "Mechanical & Repair Work", category: "isco_unit" },
    { regex: /\b(electrical|electrician|wiring|circuit)\b/gi, skill: "Electrical Work", category: "isco_unit" },
    { regex: /\b(hair|beauty|barber|cosmetology)\b/gi, skill: "Beauty & Personal Care", category: "isco_unit" },
    { regex: /\b(artisan|craft|handicraft|pottery|woodwork)\b/gi, skill: "Artisan & Craft Work", category: "isco_unit" },
    { regex: /\b(typing|data entry|office|administration|clerical)\b/gi, skill: "Office Administration", category: "isco_unit" },
  ];

  for (const pattern of skillPatterns) {
    const matches = lower.match(pattern.regex);
    if (matches) {
      const matchCount = matches.length;
      const confidence = Math.min(0.5 + matchCount * 0.15, 0.98);
      found.push({
        skill: pattern.skill,
        confidence,
        explanation: `Detected ${matchCount} reference(s) to ${pattern.skill.toLowerCase()} in your input.`,
      });
    }
  }

  // Detect years of experience
  const expMatch = text.match(/(\d+)\+?\s*years?\s*(of\s*)?experience/i);
  if (expMatch) {
    found.push({
      skill: `Experience Level: ${expMatch[1]} years`,
      confidence: 0.95,
      explanation: `Explicitly stated ${expMatch[1]} years of work experience.`,
    });
  }

  // Detect education
  const eduPatterns = [
    { regex: /\b(primary|elementary)\b/gi, level: "Primary Education" },
    { regex: /\b(secondary|high school)\b/gi, level: "Secondary Education" },
    { regex: /\b(vocational|technical training|trade school)\b/gi, level: "Vocational Training" },
    { regex: /\b(university|college|bachelor|degree)\b/gi, level: "Higher Education" },
  ];
  for (const edu of eduPatterns) {
    if (edu.regex.test(lower)) {
      found.push({
        skill: `Education: ${edu.level}`,
        confidence: 0.9,
        explanation: `Detected reference to ${edu.level.toLowerCase()}.`,
      });
      break;
    }
  }

  return found;
}

async function matchToTaxonomy(skillName: string, db: ReturnType<typeof getDb>) {
  const results = await db
    .select()
    .from(skillTaxonomy)
    .where(like(skillTaxonomy.name, `%${skillName}%`))
    .limit(3);
  if (results.length > 0) {
    return { code: results[0].code, name: results[0].name };
  }
  return { code: null, name: null };
}

export const skillsRouter = createRouter({
  // ─── EXTRACT SKILLS FROM TEXT ──────────────────────────────────────────────
  extract: publicQuery
    .input(z.object({ text: z.string().min(1) }))
    .mutation(async ({ input }) => {
      const db = getDb();
      const extracted = extractSkillsFromText(input.text);

      // Match to taxonomy if available
      const withTaxonomy = await Promise.all(
        extracted.map(async (s) => {
          const match = await matchToTaxonomy(s.skill, db);
          return {
            ...s,
            taxonomyCode: match.code,
            taxonomyName: match.name,
          };
        })
      );

      return {
        skills: withTaxonomy,
        count: withTaxonomy.length,
        inputSummary: input.text.slice(0, 200),
      };
    }),

  // ─── SAVE USER PROFILE ─────────────────────────────────────────────────────
  saveProfile: authedQuery
    .input(
      z.object({
        country: z.string().optional(),
        region: z.string().optional(),
        language: z.string().default("en"),
        educationLevel: z.string().optional(),
        yearsExperience: z.number().default(0),
        rawSkillsInput: z.string(),
        extractedSkills: z.array(
          z.object({
            rawSkill: z.string(),
            taxonomyCode: z.string().optional(),
            taxonomyName: z.string().optional(),
            confidence: z.number(),
            explanation: z.string(),
          })
        ),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = getDb();

      // Check if profile exists
      const existing = await db
        .select()
        .from(userProfiles)
        .where(eq(userProfiles.userId, ctx.user.id));

      let profileId: number;

      const structuredProfile = {
        country: input.country,
        region: input.region,
        language: input.language,
        educationLevel: input.educationLevel,
        yearsExperience: input.yearsExperience,
        skills: input.extractedSkills.map((s) => ({
          name: s.rawSkill,
          code: s.taxonomyCode,
          confidence: s.confidence,
        })),
      };

      if (existing[0]) {
        await db
          .update(userProfiles)
          .set({
            country: input.country,
            region: input.region,
            language: input.language,
            educationLevel: input.educationLevel,
            yearsExperience: input.yearsExperience,
            rawSkillsInput: input.rawSkillsInput,
            structuredProfile: structuredProfile,
            profileVersion: (existing[0].profileVersion ?? 0) + 1,
            isComplete: true,
            updatedAt: new Date(),
          })
          .where(eq(userProfiles.id, existing[0].id));
        profileId = existing[0].id;
      } else {
        const result = await db.insert(userProfiles).values({
          userId: ctx.user.id,
          country: input.country,
          region: input.region,
          language: input.language,
          educationLevel: input.educationLevel,
          yearsExperience: input.yearsExperience,
          rawSkillsInput: input.rawSkillsInput,
          structuredProfile: structuredProfile,
          isComplete: true,
        });
        profileId = Number(result[0].insertId);
      }

      // Save extracted skills
      await db.delete(extractedSkills).where(eq(extractedSkills.profileId, profileId));
      for (const skill of input.extractedSkills) {
        await db.insert(extractedSkills).values({
          profileId,
          rawSkill: skill.rawSkill,
          taxonomyCode: skill.taxonomyCode ?? null,
          taxonomyName: skill.taxonomyName ?? null,
          confidence: skill.confidence,
          explanation: skill.explanation,
        });
      }

      return { profileId, skillsCount: input.extractedSkills.length };
    }),

  // ─── GET USER PROFILE ──────────────────────────────────────────────────────
  getProfile: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const profiles = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, ctx.user.id));
    if (!profiles[0]) return null;

    const skills = await db
      .select()
      .from(extractedSkills)
      .where(eq(extractedSkills.profileId, profiles[0].id))
      .orderBy(desc(extractedSkills.confidence));

    return { ...profiles[0], skills };
  }),

  // ─── SEARCH TAXONOMY ───────────────────────────────────────────────────────
  searchTaxonomy: publicQuery
    .input(z.object({ query: z.string().min(1), limit: z.number().default(10) }))
    .query(async ({ input }) => {
      const db = getDb();
      return db
        .select()
        .from(skillTaxonomy)
        .where(like(skillTaxonomy.name, `%${input.query}%`))
        .limit(input.limit);
    }),

  // ─── ADD TAXONOMY ENTRY ────────────────────────────────────────────────────
  addTaxonomy: publicQuery
    .input(
      z.object({
        code: z.string(),
        name: z.string(),
        description: z.string().optional(),
        category: z.enum(["isco_major", "isco_submajor", "isco_minor", "isco_unit", "esco_skill", "esco_occupation", "custom"]),
        parentCode: z.string().optional(),
        level: z.number().default(1),
        altNames: z.array(z.string()).optional(),
        datasetId: z.number().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(skillTaxonomy).values({
        code: input.code,
        name: input.name,
        description: input.description,
        category: input.category,
        parentCode: input.parentCode ?? null,
        level: input.level,
        altNames: input.altNames ?? null,
        datasetId: input.datasetId ?? null,
      });
      return { id: Number(result[0].insertId) };
    }),
});
