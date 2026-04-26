import {
  mysqlTable,
  mysqlEnum,
  serial,
  varchar,
  text,
  timestamp,
  int,
  float,
  json,
  boolean,
  bigint,
  index,
} from "drizzle-orm/mysql-core";

// ─── USERS (auth feature) ──────────────────────────────────────────────────
export const users = mysqlTable("users", {
  id: serial("id").primaryKey(),
  unionId: varchar("unionId", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 320 }),
  emailNormalized: varchar("emailNormalized", { length: 320 }).unique(),
  passwordHash: text("passwordHash"),
  emailVerifiedAt: timestamp("emailVerifiedAt"),
  passwordUpdatedAt: timestamp("passwordUpdatedAt"),
  avatar: text("avatar"),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
  lastSignInAt: timestamp("lastSignInAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── SYSTEM CONFIGURATION ────────────────────────────────────────────────────
export const systemConfigs = mysqlTable("system_configs", {
  id: serial("id").primaryKey(),
  configKey: varchar("config_key", { length: 100 }).notNull().unique(),
  configValue: text("config_value").notNull(),
  description: varchar("description", { length: 500 }),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type SystemConfig = typeof systemConfigs.$inferSelect;

// ─── DATASETS ────────────────────────────────────────────────────────────────
export const datasets = mysqlTable(
  "datasets",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    type: mysqlEnum("type", [
      "skills_taxonomy",
      "labor_market",
      "automation_risk",
      "education",
      "population",
      "occupation_wages",
    ]).notNull(),
    format: mysqlEnum("format", ["csv", "json"]).notNull(),
    filePath: varchar("file_path", { length: 500 }),
    status: mysqlEnum("status", [
      "uploaded",
      "parsing",
      "mapped",
      "validated",
      "active",
      "error",
    ])
      .default("uploaded")
      .notNull(),
    rowCount: int("row_count").default(0),
    country: varchar("country", { length: 100 }),
    language: varchar("language", { length: 50 }).default("en"),
    version: int("version").default(1),
    isActive: boolean("is_active").default(false),
    errorMessage: text("error_message"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
    uploadedBy: bigint("uploaded_by", { mode: "number", unsigned: true }),
  },
  (table) => [index("idx_dataset_type").on(table.type), index("idx_dataset_country").on(table.country), index("idx_dataset_active").on(table.isActive)]
);

export type Dataset = typeof datasets.$inferSelect;
export type InsertDataset = typeof datasets.$inferInsert;

// ─── DATASET MAPPINGS ────────────────────────────────────────────────────────
export const datasetMappings = mysqlTable("dataset_mappings", {
  id: serial("id").primaryKey(),
  datasetId: bigint("dataset_id", { mode: "number", unsigned: true }).notNull(),
  sourceColumn: varchar("source_column", { length: 255 }).notNull(),
  targetField: varchar("target_field", { length: 255 }).notNull(),
  dataType: mysqlEnum("data_type", ["string", "number", "currency", "percent", "date"]).default("string"),
  isRequired: boolean("is_required").default(false),
  sampleValue: varchar("sample_value", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type DatasetMapping = typeof datasetMappings.$inferSelect;

// ─── DATASET ROWS (parsed content) ───────────────────────────────────────────
export const datasetRows = mysqlTable(
  "dataset_rows",
  {
    id: serial("id").primaryKey(),
    datasetId: bigint("dataset_id", { mode: "number", unsigned: true }).notNull(),
    rowData: json("row_data").notNull(),
    rowIndex: int("row_index").notNull(),
    isValid: boolean("is_valid").default(true),
    validationErrors: json("validation_errors"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => [index("idx_rows_dataset").on(table.datasetId)]
);

export type DatasetRow = typeof datasetRows.$inferSelect;

// ─── SKILL TAXONOMY (ISCO/ESCO structure) ──────────────────────────────────────
export const skillTaxonomy = mysqlTable(
  "skill_taxonomy",
  {
    id: serial("id").primaryKey(),
    code: varchar("code", { length: 50 }).notNull().unique(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    category: mysqlEnum("category", [
      "isco_major",
      "isco_submajor",
      "isco_minor",
      "isco_unit",
      "esco_skill",
      "esco_occupation",
      "custom",
    ]).notNull(),
    parentCode: varchar("parent_code", { length: 50 }),
    level: int("level").default(1),
    altNames: json("alt_names"),
    datasetId: bigint("dataset_id", { mode: "number", unsigned: true }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => [index("idx_taxonomy_code").on(table.code), index("idx_taxonomy_category").on(table.category)]
);

export type SkillTaxonomy = typeof skillTaxonomy.$inferSelect;

// ─── USER PROFILES ───────────────────────────────────────────────────────────
export const userProfiles = mysqlTable(
  "user_profiles",
  {
    id: serial("id").primaryKey(),
    userId: bigint("user_id", { mode: "number", unsigned: true }).notNull().unique(),
    country: varchar("country", { length: 100 }),
    region: varchar("region", { length: 200 }),
    language: varchar("language", { length: 50 }).default("en"),
    educationLevel: varchar("education_level", { length: 100 }),
    yearsExperience: int("years_experience").default(0),
    rawSkillsInput: text("raw_skills_input"),
    structuredProfile: json("structured_profile"),
    profileVersion: int("profile_version").default(1),
    isComplete: boolean("is_complete").default(false),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("idx_profile_user").on(table.userId)]
);

export type UserProfile = typeof userProfiles.$inferSelect;

// ─── EXTRACTED SKILLS ────────────────────────────────────────────────────────
export const extractedSkills = mysqlTable(
  "extracted_skills",
  {
    id: serial("id").primaryKey(),
    profileId: bigint("profile_id", { mode: "number", unsigned: true }).notNull(),
    rawSkill: varchar("raw_skill", { length: 255 }).notNull(),
    taxonomyCode: varchar("taxonomy_code", { length: 50 }),
    taxonomyName: varchar("taxonomy_name", { length: 255 }),
    confidence: float("confidence").default(0),
    extractionMethod: varchar("extraction_method", { length: 100 }).default("nlp"),
    explanation: text("explanation"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => [index("idx_extracted_profile").on(table.profileId)]
);

export type ExtractedSkill = typeof extractedSkills.$inferSelect;

// ─── AUTOMATION RISK MODELS ──────────────────────────────────────────────────
export const automationModels = mysqlTable(
  "automation_models",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    modelType: mysqlEnum("model_type", ["frey_osborne", "ilo_task", "custom"]).notNull(),
    datasetId: bigint("dataset_id", { mode: "number", unsigned: true }),
    isActive: boolean("is_active").default(false),
    version: int("version").default(1),
    metadata: json("metadata"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => [index("idx_model_active").on(table.isActive)]
);

export type AutomationModel = typeof automationModels.$inferSelect;

// ─── RISK ASSESSMENTS ────────────────────────────────────────────────────────
export const riskAssessments = mysqlTable(
  "risk_assessments",
  {
    id: serial("id").primaryKey(),
    profileId: bigint("profile_id", { mode: "number", unsigned: true }).notNull(),
    modelId: bigint("model_id", { mode: "number", unsigned: true }),
    overallRiskScore: float("overall_risk_score").notNull(),
    riskLevel: mysqlEnum("risk_level", ["low", "medium", "high", "critical"]).notNull(),
    taskBreakdown: json("task_breakdown"),
    adjacentSkills: json("adjacent_skills"),
    explanation: text("explanation"),
    recommendations: json("recommendations"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("idx_risk_profile").on(table.profileId)]
);

export type RiskAssessment = typeof riskAssessments.$inferSelect;

// ─── OPPORTUNITIES ───────────────────────────────────────────────────────────
export const opportunities = mysqlTable(
  "opportunities",
  {
    id: serial("id").primaryKey(),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    type: mysqlEnum("type", ["job", "self_employment", "training", "apprenticeship"]).notNull(),
    sector: varchar("sector", { length: 255 }),
    occupationCode: varchar("occupation_code", { length: 50 }),
    wageMin: float("wage_min"),
    wageMax: float("wage_max"),
    wageCurrency: varchar("wage_currency", { length: 10 }).default("USD"),
    wagePeriod: mysqlEnum("wage_period", ["hourly", "monthly", "annual"]).default("annual"),
    location: varchar("location", { length: 255 }),
    country: varchar("country", { length: 100 }),
    entryFeasibility: mysqlEnum("entry_feasibility", ["easy", "moderate", "hard", "very_hard"]).default("moderate"),
    sectorGrowth: mysqlEnum("sector_growth", ["declining", "stable", "growing", "fast_growing"]).default("stable"),
    requiredSkills: json("required_skills"),
    requiredEducation: varchar("required_education", { length: 255 }),
    yearsExperience: int("years_experience").default(0),
    isActive: boolean("is_active").default(true),
    datasetId: bigint("dataset_id", { mode: "number", unsigned: true }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("idx_opp_type").on(table.type),
    index("idx_opp_country").on(table.country),
    index("idx_opp_sector").on(table.sector),
    index("idx_opp_active").on(table.isActive),
  ]
);

export type Opportunity = typeof opportunities.$inferSelect;

// ─── OPPORTUNITY MATCHES ─────────────────────────────────────────────────────
export const opportunityMatches = mysqlTable(
  "opportunity_matches",
  {
    id: serial("id").primaryKey(),
    profileId: bigint("profile_id", { mode: "number", unsigned: true }).notNull(),
    opportunityId: bigint("opportunity_id", { mode: "number", unsigned: true }).notNull(),
    matchScore: float("match_score").notNull(),
    matchReasons: json("match_reasons"),
    skillGaps: json("skill_gaps"),
    feasibilityScore: float("feasibility_score"),
    wageProjection: json("wage_projection"),
    status: mysqlEnum("status", ["suggested", "saved", "applied", "dismissed"]).default("suggested"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => [index("idx_match_profile").on(table.profileId), index("idx_match_opp").on(table.opportunityId)]
);

export type OpportunityMatch = typeof opportunityMatches.$inferSelect;
