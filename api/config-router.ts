import { z } from "zod";
import { createRouter, publicQuery, adminQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { systemConfigs } from "@db/schema";
import { eq } from "drizzle-orm";

export const configRouter = createRouter({
  // ─── GET ALL CONFIGS ──────────────────────────────────────────────────────
  list: publicQuery.query(async () => {
    const db = getDb();
    return db.select().from(systemConfigs);
  }),

  // ─── GET SINGLE CONFIG ─────────────────────────────────────────────────────
  get: publicQuery
    .input(z.object({ key: z.string() }))
    .query(async ({ input }) => {
      const db = getDb();
      const result = await db.select().from(systemConfigs).where(eq(systemConfigs.configKey, input.key));
      return result[0] ?? null;
    }),

  // ─── SET CONFIG ────────────────────────────────────────────────────────────
  set: adminQuery
    .input(
      z.object({
        key: z.string(),
        value: z.string(),
        description: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      const existing = await db
        .select()
        .from(systemConfigs)
        .where(eq(systemConfigs.configKey, input.key));

      if (existing[0]) {
        await db
          .update(systemConfigs)
          .set({
            configValue: input.value,
            description: input.description ?? existing[0].description,
            updatedAt: new Date(),
          })
          .where(eq(systemConfigs.configKey, input.key));
      } else {
        await db.insert(systemConfigs).values({
          configKey: input.key,
          configValue: input.value,
          description: input.description,
        });
      }
      return { success: true };
    }),

  // ─── BULK UPDATE ───────────────────────────────────────────────────────────
  bulkSet: adminQuery
    .input(z.array(z.object({ key: z.string(), value: z.string(), description: z.string().optional() })))
    .mutation(async ({ input }) => {
      const db = getDb();
      for (const item of input) {
        const existing = await db
          .select()
          .from(systemConfigs)
          .where(eq(systemConfigs.configKey, item.key));
        if (existing[0]) {
          await db
            .update(systemConfigs)
            .set({ configValue: item.value, updatedAt: new Date() })
            .where(eq(systemConfigs.configKey, item.key));
        } else {
          await db.insert(systemConfigs).values({
            configKey: item.key,
            configValue: item.value,
            description: item.description,
          });
        }
      }
      return { success: true };
    }),

  // ─── GET ACTIVE CONFIGURATION (convenience) ──────────────────────────────────
  activeConfig: publicQuery.query(async () => {
    const db = getDb();
    const all = await db.select().from(systemConfigs);
    const config: Record<string, string> = {};
    for (const c of all) {
      try {
        config[c.configKey] = JSON.parse(c.configValue);
      } catch {
        config[c.configKey] = c.configValue;
      }
    }
    return {
      country: config.active_country ?? "global",
      language: config.active_language ?? "en",
      datasets: {
        skillsTaxonomy: config.active_skills_taxonomy_dataset_id,
        laborMarket: config.active_labor_market_dataset_id,
        automationRisk: config.active_automation_risk_dataset_id,
        education: config.active_education_dataset_id,
      },
      opportunityTypes: config.active_opportunity_types ?? ["job", "self_employment", "training"],
      raw: config,
    };
  }),
});
