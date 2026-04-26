import { z } from "zod";
import { createRouter, publicQuery, adminQuery, authedQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { datasets, datasetMappings, datasetRows, type Dataset, type DatasetMapping } from "@db/schema";
import { eq, desc, and } from "drizzle-orm";

export const datasetRouter = createRouter({
  // ─── LIST DATASETS ─────────────────────────────────────────────────────────
  list: publicQuery
    .input(z.object({ type: z.string().optional(), country: z.string().optional() }).optional())
    .query(async ({ input }) => {
      const db = getDb();
      const conditions = [];
      if (input?.type) conditions.push(eq(datasets.type, input.type as typeof datasets.$inferSelect.type));
      if (input?.country) conditions.push(eq(datasets.country, input.country));

      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

      return db
        .select()
        .from(datasets)
        .where(whereClause)
        .orderBy(desc(datasets.createdAt));
    }),

  // ─── GET SINGLE DATASET ────────────────────────────────────────────────────
  get: publicQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();
      const result = await db.select().from(datasets).where(eq(datasets.id, input.id));
      const mappings = await db
        .select()
        .from(datasetMappings)
        .where(eq(datasetMappings.datasetId, input.id));
      const rows = await db
        .select()
        .from(datasetRows)
        .where(eq(datasetRows.datasetId, input.id))
        .limit(10);
      return {
        dataset: result[0],
        mappings,
        preview: rows,
      };
    }),

  // ─── CREATE DATASET ───────────────────────────────────────────────────────
  create: authedQuery
    .input(
      z.object({
        name: z.string().min(1),
        description: z.string().optional(),
        type: z.enum(["skills_taxonomy", "labor_market", "automation_risk", "education", "population", "occupation_wages"]),
        country: z.string().optional(),
        language: z.string().default("en"),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = getDb();
      const result = await db.insert(datasets).values({
        name: input.name,
        description: input.description,
        type: input.type,
        format: "csv",
        country: input.country,
        language: input.language,
        status: "uploaded",
        uploadedBy: ctx.user.id,
        isActive: false,
      });
      return { id: Number(result[0].insertId), message: "Dataset created. Upload file next." };
    }),

  // ─── SET COLUMN MAPPINGS ───────────────────────────────────────────────────
  setMappings: authedQuery
    .input(
      z.object({
        datasetId: z.number(),
        mappings: z.array(
          z.object({
            sourceColumn: z.string(),
            targetField: z.string(),
            dataType: z.enum(["string", "number", "currency", "percent", "date"]).optional(),
            isRequired: z.boolean().optional(),
          })
        ),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();
      // Clear existing mappings
      await db.delete(datasetMappings).where(eq(datasetMappings.datasetId, input.datasetId));
      // Insert new mappings
      for (const mapping of input.mappings) {
        await db.insert(datasetMappings).values({
          datasetId: input.datasetId,
          sourceColumn: mapping.sourceColumn,
          targetField: mapping.targetField,
          dataType: mapping.dataType ?? "string",
          isRequired: mapping.isRequired ?? false,
        });
      }
      // Update dataset status
      await db
        .update(datasets)
        .set({ status: "mapped", updatedAt: new Date() })
        .where(eq(datasets.id, input.datasetId));
      return { success: true };
    }),

  // ─── VALIDATE DATASET ──────────────────────────────────────────────────────
  validate: authedQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      const ds = await db.select().from(datasets).where(eq(datasets.id, input.id));
      if (!ds[0]) throw new Error("Dataset not found");

      const mappings = await db
        .select()
        .from(datasetMappings)
        .where(eq(datasetMappings.datasetId, input.id));

      const rows = await db
        .select()
        .from(datasetRows)
        .where(eq(datasetRows.datasetId, input.id));

      const requiredMappings = mappings.filter((m: DatasetMapping) => m.isRequired);
      let invalidCount = 0;
      const errors: string[] = [];

      for (const row of rows) {
        const rowData = row.rowData as Record<string, unknown>;
        const rowErrors: string[] = [];
        for (const mapping of requiredMappings) {
          const val = rowData[mapping.sourceColumn];
          if (val === undefined || val === null || val === "") {
            rowErrors.push(`Missing ${mapping.targetField}`);
          }
        }
        if (rowErrors.length > 0) {
          invalidCount++;
          await db
            .update(datasetRows)
            .set({
              isValid: false,
              validationErrors: rowErrors,
            })
            .where(eq(datasetRows.id, row.id));
        }
      }

      if (invalidCount > 0) {
        errors.push(`${invalidCount} rows have missing required fields`);
      }

      await db
        .update(datasets)
        .set({
          status: errors.length > 0 ? "error" : "validated",
          errorMessage: errors.length > 0 ? errors.join("; ") : null,
          updatedAt: new Date(),
        })
        .where(eq(datasets.id, input.id));

      return { valid: errors.length === 0, errors, totalRows: rows.length, invalidRows: invalidCount };
    }),

  // ─── ACTIVATE DATASET ──────────────────────────────────────────────────────
  activate: adminQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      const ds = await db.select().from(datasets).where(eq(datasets.id, input.id));
      if (!ds[0]) throw new Error("Dataset not found");
      if (ds[0].status !== "validated") {
        throw new Error("Dataset must be validated before activation");
      }

      // Deactivate other datasets of same type and country
      if (ds[0].country) {
        await db
          .update(datasets)
          .set({ isActive: false, updatedAt: new Date() })
          .where(
            and(
              eq(datasets.type, ds[0].type),
              eq(datasets.country, ds[0].country),
              eq(datasets.isActive, true)
            )
          );
      } else {
        await db
          .update(datasets)
          .set({ isActive: false, updatedAt: new Date() })
          .where(and(eq(datasets.type, ds[0].type), eq(datasets.isActive, true)));
      }

      // Activate this dataset
      await db
        .update(datasets)
        .set({ status: "active", isActive: true, updatedAt: new Date() })
        .where(eq(datasets.id, input.id));

      return { success: true };
    }),

  // ─── GET ROWS ──────────────────────────────────────────────────────────────
  getRows: publicQuery
    .input(z.object({ datasetId: z.number(), limit: z.number().default(50), offset: z.number().default(0) }))
    .query(async ({ input }) => {
      const db = getDb();
      return db
        .select()
        .from(datasetRows)
        .where(eq(datasetRows.datasetId, input.datasetId))
        .limit(input.limit)
        .offset(input.offset);
    }),

  // ─── DELETE DATASET ────────────────────────────────────────────────────────
  delete: adminQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db.delete(datasetRows).where(eq(datasetRows.datasetId, input.id));
      await db.delete(datasetMappings).where(eq(datasetMappings.datasetId, input.id));
      await db.delete(datasets).where(eq(datasets.id, input.id));
      return { success: true };
    }),

  // ─── GET ACTIVE DATASETS SUMMARY ───────────────────────────────────────────
  activeSummary: publicQuery.query(async () => {
    const db = getDb();
    const active = await db.select().from(datasets).where(eq(datasets.isActive, true));
    return active.reduce(
      (acc: Record<string, Dataset>, ds: Dataset) => {
        acc[ds.type] = ds;
        return acc;
      },
      {} as Record<string, Dataset>
    );
  }),
});
