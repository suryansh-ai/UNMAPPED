import { relations } from "drizzle-orm";
import {
  users,
  datasets,
  datasetMappings,
  datasetRows,
  userProfiles,
  extractedSkills,
  riskAssessments,
  opportunities,
  opportunityMatches,
} from "./schema";

export const usersRelations = relations(users, ({ many }) => ({
  profiles: many(userProfiles),
  datasets: many(datasets),
}));

export const datasetsRelations = relations(datasets, ({ many }) => ({
  mappings: many(datasetMappings),
  rows: many(datasetRows),
}));

export const datasetMappingsRelations = relations(datasetMappings, ({ one }) => ({
  dataset: one(datasets, { fields: [datasetMappings.datasetId], references: [datasets.id] }),
}));

export const datasetRowsRelations = relations(datasetRows, ({ one }) => ({
  dataset: one(datasets, { fields: [datasetRows.datasetId], references: [datasets.id] }),
}));

export const userProfilesRelations = relations(userProfiles, ({ one, many }) => ({
  user: one(users, { fields: [userProfiles.userId], references: [users.id] }),
  extractedSkills: many(extractedSkills),
  riskAssessments: many(riskAssessments),
  opportunityMatches: many(opportunityMatches),
}));

export const extractedSkillsRelations = relations(extractedSkills, ({ one }) => ({
  profile: one(userProfiles, { fields: [extractedSkills.profileId], references: [userProfiles.id] }),
}));

export const riskAssessmentsRelations = relations(riskAssessments, ({ one }) => ({
  profile: one(userProfiles, { fields: [riskAssessments.profileId], references: [userProfiles.id] }),
}));

export const opportunitiesRelations = relations(opportunities, ({ many }) => ({
  matches: many(opportunityMatches),
}));

export const opportunityMatchesRelations = relations(opportunityMatches, ({ one }) => ({
  profile: one(userProfiles, { fields: [opportunityMatches.profileId], references: [userProfiles.id] }),
  opportunity: one(opportunities, { fields: [opportunityMatches.opportunityId], references: [opportunities.id] }),
}));
