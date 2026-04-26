import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { HttpBindings } from "@hono/node-server";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "./router";
import { createContext } from "./context";
import { env } from "./lib/env";
import { createOAuthCallbackHandler } from "./kimi/auth";
import { Paths } from "@contracts/constants";
import { getDb } from "./queries/connection";
import { datasets, datasetRows } from "@db/schema";
import { eq } from "drizzle-orm";
import { authenticateRequest } from "./kimi/auth";
import { parseUploadedFile, UploadError } from "./lib/upload";
import { rateLimit } from "./lib/ratelimit";
import { logInfo, logWarn } from "./lib/log";

const app = new Hono<{ Bindings: HttpBindings }>();

app.use(bodyLimit({ maxSize: 50 * 1024 * 1024 }));
app.get(Paths.oauthCallback, createOAuthCallbackHandler());

app.get("/api/public/oauth-config", (c) => {
  const appId = env.appId?.trim();
  const kimiAuthUrl = env.kimiAuthUrl?.trim();

  if (!appId || !kimiAuthUrl) {
    return c.json(
      { error: "OAuth configuration is not available" },
      500,
    );
  }

  return c.json({ appId, kimiAuthUrl });
});

// ─── FILE UPLOAD ENDPOINT ───────────────────────────────────────────────────
app.post("/api/upload/:datasetId", async (c) => {
  try {
    const user = await authenticateRequest(c.req.raw.headers);
    const datasetId = Number(c.req.param("datasetId"));

    if (!Number.isInteger(datasetId) || datasetId <= 0) {
      return c.json({ error: "Invalid dataset id" }, 400);
    }

    const db = getDb();
    const dataset = await db.select().from(datasets).where(eq(datasets.id, datasetId));

    if (!dataset[0]) {
      return c.json({ error: "Dataset not found" }, 404);
    }

    if (user.role !== "admin" && dataset[0].uploadedBy !== user.id) {
      return c.json({ error: "Forbidden" }, 403);
    }

    const formData = await c.req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return c.json({ error: "No file provided" }, 400);
    }

    const parsedUpload = await parseUploadedFile(file);

    await db
      .update(datasets)
      .set({
        status: "uploaded",
        rowCount: parsedUpload.rows.length,
        format: parsedUpload.format,
        updatedAt: new Date(),
      })
      .where(eq(datasets.id, datasetId));

    await db.delete(datasetRows).where(eq(datasetRows.datasetId, datasetId));

    const rowInserts = parsedUpload.rows.map((row, idx) => ({
      datasetId,
      rowData: row,
      rowIndex: idx,
      isValid: true,
      validationErrors: null,
    }));

    const batchSize = 500;
    for (let i = 0; i < rowInserts.length; i += batchSize) {
      const batch = rowInserts.slice(i, i + batchSize);
      await db.insert(datasetRows).values(batch);
    }

    return c.json({
      success: true,
      rowCount: parsedUpload.rows.length,
      headers: parsedUpload.headers,
      preview: parsedUpload.rows.slice(0, 5),
    });
  } catch (err) {
    if (err instanceof UploadError) {
      return c.json({ error: err.message }, err.status);
    }

    console.error("Upload error:", err);
    return c.json({ error: "Upload failed" }, 500);
  }
});

// ─── tRPC HANDLER ────────────────────────────────────────────────────────────
app.use("/api/trpc/*", async (c) => {
  const startedAt = Date.now();
  const key = c.req.path;
  const limit = 120;
  const windowMs = 60_000;
  const rl = rateLimit({ req: c.req.raw, key, limit, windowMs });
  c.header("x-ratelimit-limit", String(limit));
  c.header("x-ratelimit-remaining", String(rl.remaining));
  c.header("x-ratelimit-reset", String(Math.ceil(rl.resetInMs / 1000)));
  if (!rl.ok) {
    logWarn("rate_limited", { path: c.req.path, id: rl.id });
    return c.json({ error: "Too Many Requests" }, 429);
  }

  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req: c.req.raw,
    router: appRouter,
    createContext,
  }).finally(() => {
    logInfo("request", {
      path: c.req.path,
      method: c.req.method,
      durationMs: Date.now() - startedAt,
    });
  });
});
app.all("/api/*", (c) => c.json({ error: "Not Found" }, 404));

export default app;

if (env.isProduction) {
  const { serve } = await import("@hono/node-server");
  const { serveStaticFiles } = await import("./lib/vite");
  serveStaticFiles(app);

  const port = parseInt(process.env.PORT || "3000");
  serve({ fetch: app.fetch, port }, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}
