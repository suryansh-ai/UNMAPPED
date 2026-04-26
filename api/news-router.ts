import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { HttpClient } from "./lib/http";
import { withCache } from "./lib/cache";
import { providerError } from "./lib/errors";
import { logInfo } from "./lib/log";

const GDELT = new HttpClient("https://api.gdeltproject.org");

type GdeltDocResponse = {
  articles?: Array<{
    title?: string;
    url?: string;
    domain?: string;
    language?: string;
    sourceCountry?: string;
    seendate?: string;
    socialimage?: string;
  }>;
};

function normalizeArticles(items: NonNullable<GdeltDocResponse["articles"]>) {
  return items
    .map((a) => ({
      title: typeof a.title === "string" ? a.title : null,
      url: typeof a.url === "string" ? a.url : null,
      domain: typeof a.domain === "string" ? a.domain : null,
      language: typeof a.language === "string" ? a.language : null,
      sourceCountry: typeof a.sourceCountry === "string" ? a.sourceCountry : null,
      publishedAt: typeof a.seendate === "string" ? a.seendate : null,
      imageUrl: typeof a.socialimage === "string" ? a.socialimage : null,
    }))
    .filter((a) => a.url && a.title);
}

export const newsRouter = createRouter({
  search: publicQuery
    .input(
      z.object({
        q: z.string().trim().min(2),
        mode: z.enum(["ArtList", "TimelineVolRaw"]).default("ArtList"),
        maxRecords: z.number().int().min(1).max(100).default(25),
        format: z.literal("json").default("json"),
        from: z.string().trim().optional(),
        to: z.string().trim().optional(),
      }),
    )
    .query(async ({ input }) => {
      const cacheKey = `news:search:${input.q.toLowerCase()}:${input.maxRecords}:${input.from ?? ""}:${input.to ?? ""}`;
      const startedAt = Date.now();

      const { value, cache } = await withCache({
        key: cacheKey,
        ttlMs: 15 * 60 * 1000,
        fetcher: async () => {
          try {
            const resp = await GDELT.get<GdeltDocResponse>("/api/v2/doc/doc", {
              query: input.q,
              mode: input.mode,
              format: input.format,
              maxrecords: input.maxRecords,
              ...(input.from ? { startdatetime: input.from } : {}),
              ...(input.to ? { enddatetime: input.to } : {}),
            });

            const items = normalizeArticles(resp.articles ?? []);
            return {
              provider: "GDELT 2.1",
              query: input.q,
              count: items.length,
              articles: items,
            };
          } catch (err: any) {
            throw providerError("News provider failed.", {
              provider: "GDELT",
              status: err?.status,
              url: err?.url,
            });
          }
        },
      });

      logInfo("provider_call", {
        domain: "news",
        endpoint: "search",
        cache,
        durationMs: Date.now() - startedAt,
      });
      return value;
    }),
});

