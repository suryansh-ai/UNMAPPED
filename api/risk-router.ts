import { z } from "zod";
import { createRouter, publicQuery, authedQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { riskAssessments, userProfiles, extractedSkills, automationModels, systemConfigs, type ExtractedSkill } from "@db/schema";
import { eq, desc } from "drizzle-orm";

// ─── RISK ASSESSMENT ENGINE ──────────────────────────────────────────────────

// LMIC-specific risk adjustments based on Frey & Osborne (2017) with context calibration
// Source: Frey, C. B., & Osborne, M. A. (2017). The future of employment.
// LMIC adjustments account for: lower automation adoption, infrastructure constraints, labor cost advantages
const LMIC_RISK_DATA = [
  // High risk occupations (Frey-Osborne > 0.7, LMIC-adjusted lower)
  { keywords: ["data entry", "typing", "clerical", "filing", "sorting"], freyOsborne: 0.81, lmicAdjusted: 0.58, explanation: "Digital automation of clerical work, but LMICs have lower digitization rates" },
  { keywords: ["cleaning", "janitor", "housekeeping"], freyOsborne: 0.87, lmicAdjusted: 0.65, explanation: "Routine cleaning tasks highly automatable, but LMIC demand remains due to low labor costs" },
  { keywords: ["assembly", "packaging", "factory"], freyOsborne: 0.88, lmicAdjusted: 0.62, explanation: "Robotics replacing assembly but adoption slower in LMICs due to capital constraints" },
  { keywords: ["agricultural", "farming", "harvest"], freyOsborne: 0.82, lmicAdjusted: 0.55, explanation: "Mechanization possible but limited by land fragmentation and capital constraints in LMICs" },
  { keywords: ["security guard", "guarding"], freyOsborne: 0.78, lmicAdjusted: 0.52, explanation: "Surveillance technology advancing but human security remains cost-effective in LMICs" },
  { keywords: ["driving", "transport", "delivery"], freyOsborne: 0.62, lmicAdjusted: 0.45, explanation: "Autonomous vehicles emerging but LMIC infrastructure delays adoption" },
  
  // Medium risk occupations (Frey-Osborne 0.4-0.7)
  { keywords: ["retail", "sales", "cashier"], freyOsborne: 0.55, lmicAdjusted: 0.40, explanation: "E-commerce impacts retail but personal selling remains important in LMICs" },
  { keywords: ["accounting", "bookkeeping"], freyOsborne: 0.52, lmicAdjusted: 0.38, explanation: "Software automates routine tasks but judgment roles persist, especially in informal sectors" },
  { keywords: ["administration", "office"], freyOsborne: 0.52, lmicAdjusted: 0.38, explanation: "Software automates routine tasks but judgment roles persist" },
  { keywords: ["logistics", "warehouse"], freyOsborne: 0.58, lmicAdjusted: 0.42, explanation: "Automation advancing but LMIC logistics rely heavily on manual labor" },
  { keywords: ["customer service", "call center"], freyOsborne: 0.48, lmicAdjusted: 0.35, explanation: "Chatbots handle routine queries but complex service requires human interaction" },
  { keywords: ["textile", "sewing", "garment"], freyOsborne: 0.55, lmicAdjusted: 0.38, explanation: "Automated sewing exists but LMIC garment industry relies on low-cost labor" },
  { keywords: ["construction", "building", "masonry"], freyOsborne: 0.48, lmicAdjusted: 0.35, explanation: "Construction automation limited by site variability and informal work arrangements" },
  { keywords: ["mechanic", "repair"], freyOsborne: 0.45, lmicAdjusted: 0.30, explanation: "Diagnostic tools assist but repair work requires adaptability in unstructured environments" },
  
  // Low risk occupations (Frey-Osborne < 0.4)
  { keywords: ["healthcare", "nursing", "caregiving", "medical"], freyOsborne: 0.18, lmicAdjusted: 0.12, explanation: "Healthcare requires complex human judgment and empathy, low automation risk globally" },
  { keywords: ["teaching", "education", "training", "tutoring"], freyOsborne: 0.22, lmicAdjusted: 0.15, explanation: "Education requires social intelligence and adaptation, especially critical in LMIC contexts" },
  { keywords: ["management", "supervision", "leadership"], freyOsborne: 0.25, lmicAdjusted: 0.18, explanation: "Leadership and strategic decisions remain human domains" },
  { keywords: ["artisan", "craft", "handicraft"], freyOsborne: 0.28, lmicAdjusted: 0.18, explanation: "Handcrafted goods valued precisely for human touch, especially in tourism and export markets" },
  { keywords: ["electrical", "electrician"], freyOsborne: 0.35, lmicAdjusted: 0.25, explanation: "Skilled trades require problem-solving in unstructured environments" },
  { keywords: ["cooking", "culinary", "chef", "food preparation"], freyOsborne: 0.32, lmicAdjusted: 0.22, explanation: "Food preparation varies widely; informal food sector highly resilient" },
  { keywords: ["beauty", "hair", "barber", "cosmetology"], freyOsborne: 0.25, lmicAdjusted: 0.15, explanation: "Personal care services require human touch and are highly localized" },
  { keywords: ["it", "coding", "programming", "software", "technology"], freyOsborne: 0.15, lmicAdjusted: 0.10, explanation: "Tech creators benefit from AI rather than being replaced; high growth potential in LMICs" },
  { keywords: ["entrepreneur", "self-employed", "business owner"], freyOsborne: 0.20, lmicAdjusted: 0.12, explanation: "Entrepreneurship requires adaptability and local knowledge, highly resilient to automation" },
];

function getRiskFromData(skillName: string, useLMICAdjustment: boolean = true): { riskScore: number; explanation: string; freyOsborne: number } {
  const skillLower = skillName.toLowerCase();
  
  for (const data of LMIC_RISK_DATA) {
    for (const keyword of data.keywords) {
      if (skillLower.includes(keyword)) {
        return {
          riskScore: useLMICAdjustment ? data.lmicAdjusted : data.freyOsborne,
          explanation: data.explanation,
          freyOsborne: data.freyOsborne,
        };
      }
    }
  }
  
  // Default based on general patterns
  return {
    riskScore: useLMICAdjustment ? 0.45 : 0.55,
    explanation: "Moderate risk: Skills may be partially augmented by AI but require human oversight. LMIC context provides some protection through lower automation adoption.",
    freyOsborne: 0.55,
  };
}

function calculateAutomationRisk(skills: { rawSkill: string; confidence: number }[], userCountry?: string): {
  overallScore: number;
  riskLevel: string;
  taskBreakdown: { task: string; riskScore: number; explanation: string }[];
  adjacentSkills: { skill: string; reason: string }[];
  explanation: string;
  recommendations: string[];
} {
  // Determine if we should use LMIC-adjusted scores
  const lmicCountries = ["kenya", "nigeria", "india", "bangladesh", "ethiopia", "tanzania", "uganda", "ghana", "pakistan", "vietnam", "philippines", "indonesia", "brazil", "mexico", "colombia", "peru", "south africa", "egypt", "morocco"];
  const useLMICAdjustment = !userCountry || lmicCountries.includes(userCountry.toLowerCase());

  let totalRisk = 0;
  let totalFreyOsborne = 0;
  const taskBreakdown: { task: string; riskScore: number; explanation: string }[] = [];
  const adjacentSkills: { skill: string; reason: string }[] = [];

  for (const skill of skills) {
    const riskData = getRiskFromData(skill.rawSkill, useLMICAdjustment);
    const riskScore = riskData.riskScore;
    
    totalRisk += riskScore * skill.confidence;
    totalFreyOsborne += riskData.freyOsborne * skill.confidence;
    
    taskBreakdown.push({
      task: skill.rawSkill,
      riskScore,
      explanation: riskData.explanation,
    });

    // Suggest adjacent skills based on current skill
    const skillLower = skill.rawSkill.toLowerCase();
    let adjSkill: string | null = null;
    let adjReason = "";

    if (skillLower.includes("agriculture") || skillLower.includes("farming")) {
      adjSkill = "Agri-tech & Precision Farming";
      adjReason = "Digital tools are transforming agriculture; these skills increase resilience";
    } else if (skillLower.includes("sales") || skillLower.includes("retail")) {
      adjSkill = "E-commerce & Digital Marketing";
      adjReason = "Online commerce is growing rapidly in LMICs; digital sales skills are highly valuable";
    } else if (skillLower.includes("driving") || skillLower.includes("transport")) {
      adjSkill = "Logistics Management & Fleet Operations";
      adjReason = "Moving up the value chain from driving to managing logistics operations";
    } else if (skillLower.includes("cleaning") || skillLower.includes("maintenance")) {
      adjSkill = "Facility Management & Operations";
      adjReason = "Supervisory roles in facility management are less automatable";
    } else if (skillLower.includes("textile") || skillLower.includes("sewing")) {
      adjSkill = "Fashion Design & E-commerce";
      adjReason = "Design and direct-to-consumer sales capture more value than production alone";
    } else if (skillLower.includes("construction") || skillLower.includes("building")) {
      adjSkill = "Green Building & Solar Installation";
      adjReason = "Renewable energy and sustainable construction are fast-growing sectors";
    } else if (skillLower.includes("mechanic") || skillLower.includes("repair")) {
      adjSkill = "EV & Solar System Maintenance";
      adjReason = "Electric vehicles and solar systems represent growing maintenance markets";
    } else {
      adjSkill = "Digital Literacy & Tool Adaptation";
      adjReason = "Technology oversight and management of automated systems across all sectors";
    }

    const exists = adjacentSkills.find((s) => s.skill === adjSkill);
    if (!exists && adjSkill) {
      adjacentSkills.push({ skill: adjSkill, reason: adjReason });
    }
  }

  const overallScore = skills.length > 0 ? totalRisk / skills.length : 0.5;
  const freyOsborneScore = skills.length > 0 ? totalFreyOsborne / skills.length : 0.5;
  
  let riskLevel = "medium";
  if (overallScore >= 0.7) riskLevel = "critical";
  else if (overallScore >= 0.55) riskLevel = "high";
  else if (overallScore <= 0.35) riskLevel = "low";

  const recommendations: string[] = [];
  
  if (useLMICAdjustment) {
    recommendations.push("Your risk is calibrated for LMIC context — automation adoption is slower but accelerating");
    if (riskLevel === "critical" || riskLevel === "high") {
      recommendations.push("Focus on skills that combine human judgment with technology adoption");
      recommendations.push("Consider sectors with strong LMIC growth: renewable energy, digital services, healthcare");
      recommendations.push("Build digital literacy to stay ahead of automation curves");
    } else if (riskLevel === "medium") {
      recommendations.push("Your skills have moderate automation exposure; LMIC labor cost advantages provide some protection");
      recommendations.push("Invest in adjacent digital skills to future-proof your career");
      recommendations.push("Target mixed human+digital roles for better resilience and income growth");
    } else {
      recommendations.push("Your skills are highly resilient to automation in any context");
      recommendations.push("Consider how technology can amplify your impact and reach");
      recommendations.push("Mentoring others in your field can create additional income streams");
    }
  } else {
    if (riskLevel === "critical" || riskLevel === "high") {
      recommendations.push("Prioritize upskilling in digital and interpersonal skills");
      recommendations.push("Seek roles that combine human judgment with technology");
      recommendations.push("Consider adjacent career paths with lower automation exposure");
    } else if (riskLevel === "medium") {
      recommendations.push("Develop complementary technical skills to stay competitive");
      recommendations.push("Focus on tasks requiring creativity and complex problem-solving");
    } else {
      recommendations.push("Your skills have strong human-centric value");
      recommendations.push("Consider how technology can amplify rather than replace your work");
    }
  }

  const contextLabel = useLMICAdjustment ? "LMIC-adjusted" : "Global";
  
  return {
    overallScore: Math.round(overallScore * 100) / 100,
    riskLevel,
    taskBreakdown,
    adjacentSkills: adjacentSkills.slice(0, 4),
    explanation: `Based on your ${skills.length} identified skills, your ${contextLabel} automation risk is ${Math.round(overallScore * 100)}%. ${riskLevel === "low" ? "Your skill set emphasizes human-centric capabilities that are resilient to automation." : riskLevel === "critical" || riskLevel === "high" ? "Several of your skills face significant automation pressure. Reskilling is recommended." : "Your skills have a balanced risk profile with moderate exposure."} ${useLMICAdjustment ? "Scores are adjusted for LMIC contexts where automation adoption is slower." : ""} (Global baseline: ${Math.round(freyOsborneScore * 100)}%)`,
    recommendations,
  };
}

export const riskRouter = createRouter({
  // ─── ASSESS RISK FOR PROFILE ───────────────────────────────────────────────
  assess: authedQuery
    .input(z.object({ profileId: z.number().optional() }))
    .mutation(async ({ input, ctx }) => {
      const db = getDb();

      let profileId: number;
      if (input.profileId) {
        profileId = input.profileId;
      } else {
        const profiles = await db
          .select()
          .from(userProfiles)
          .where(eq(userProfiles.userId, ctx.user.id));
        if (!profiles[0]) throw new Error("No profile found");
        profileId = profiles[0].id;
      }

      // Get profile for country context
      const profiles = await db
        .select()
        .from(userProfiles)
        .where(eq(userProfiles.id, profileId));
      const profile = profiles[0];

      const skills = await db
        .select()
        .from(extractedSkills)
        .where(eq(extractedSkills.profileId, profileId))
        .orderBy(desc(extractedSkills.confidence));

      if (skills.length === 0) {
        throw new Error("No skills extracted for this profile");
      }

      // Check if LMIC adjustment is enabled in config
      const lmicConfig = await db
        .select()
        .from(systemConfigs)
        .where(eq(systemConfigs.configKey, "lmic_risk_adjustment_enabled"));
      const lmicEnabled = lmicConfig.length > 0 && lmicConfig[0].configValue === "true";

      const assessment = calculateAutomationRisk(
        skills.map((s: ExtractedSkill) => ({ rawSkill: s.rawSkill, confidence: s.confidence ?? 0.5 })),
        lmicEnabled && profile.country ? profile.country : undefined
      );

      // Check for active risk model
      const models = await db
        .select()
        .from(automationModels)
        .where(eq(automationModels.isActive, true));
      const activeModel = models[0];

      // Save assessment
      const existing = await db
        .select()
        .from(riskAssessments)
        .where(eq(riskAssessments.profileId, profileId));

      if (existing[0]) {
        await db
          .update(riskAssessments)
          .set({
            modelId: activeModel?.id ?? null,
            overallRiskScore: assessment.overallScore,
            riskLevel: assessment.riskLevel as "low" | "medium" | "high" | "critical",
            taskBreakdown: assessment.taskBreakdown,
            adjacentSkills: assessment.adjacentSkills,
            explanation: assessment.explanation,
            recommendations: assessment.recommendations,
            updatedAt: new Date(),
          })
          .where(eq(riskAssessments.id, existing[0].id));
      } else {
        await db.insert(riskAssessments).values({
          profileId,
          modelId: activeModel?.id ?? null,
          overallRiskScore: assessment.overallScore,
          riskLevel: assessment.riskLevel as "low" | "medium" | "high" | "critical",
          taskBreakdown: assessment.taskBreakdown,
          adjacentSkills: assessment.adjacentSkills,
          explanation: assessment.explanation,
          recommendations: assessment.recommendations,
        });
      }

      return assessment;
    }),

  // ─── GET RISK ASSESSMENT ───────────────────────────────────────────────────
  getAssessment: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const profiles = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, ctx.user.id));
    if (!profiles[0]) return null;

    const assessments = await db
      .select()
      .from(riskAssessments)
      .where(eq(riskAssessments.profileId, profiles[0].id));
    return assessments[0] ?? null;
  }),

  // ─── LIST AUTOMATION MODELS ─────────────────────────────────────────────────
  listModels: publicQuery.query(async () => {
    const db = getDb();
    return db.select().from(automationModels).orderBy(desc(automationModels.createdAt));
  }),

  // ─── CREATE AUTOMATION MODEL ───────────────────────────────────────────────
  createModel: publicQuery
    .input(
      z.object({
        name: z.string(),
        description: z.string().optional(),
        modelType: z.enum(["frey_osborne", "ilo_task", "custom"]),
        datasetId: z.number().optional(),
        metadata: z.object({}).passthrough().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const result = await db.insert(automationModels).values({
        name: input.name,
        description: input.description,
        modelType: input.modelType,
        datasetId: input.datasetId ?? null,
        metadata: input.metadata ?? null,
      });
      return { id: Number(result[0].insertId) };
    }),

  // ─── ACTIVATE MODEL ─────────────────────────────────────────────────────────
  activateModel: publicQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db
        .update(automationModels)
        .set({ isActive: false })
        .where(eq(automationModels.isActive, true));
      await db
        .update(automationModels)
        .set({ isActive: true })
        .where(eq(automationModels.id, input.id));
      return { success: true };
    }),
});