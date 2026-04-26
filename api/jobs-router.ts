import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { HttpClient } from "./lib/http";
import { withCache } from "./lib/cache";
import { providerError } from "./lib/errors";
import { logInfo } from "./lib/log";

const REMOTIVE = new HttpClient("https://remotive.com");

type RemotiveJob = {
  id: number;
  title: string;
  company_name: string;
  category: string;
  job_type: string;
  publication_date: string;
  candidate_required_location?: string;
  salary?: string;
  url: string;
  tags?: string[];
};

type RemotiveResponse = {
  jobs?: RemotiveJob[];
};

function normalize(job: RemotiveJob) {
  return {
    id: String(job.id),
    title: job.title,
    company: job.company_name,
    category: job.category,
    jobType: job.job_type,
    location: job.candidate_required_location ?? null,
    salary: job.salary ?? null,
    tags: job.tags ?? [],
    url: job.url,
    publishedAt: job.publication_date,
    source: "remotive.com",
  };
}

export const jobsRouter = createRouter({
  search: publicQuery
    .input(
      z.object({
        query: z.string().trim().optional(),
        category: z.string().trim().optional(),
        limit: z.number().int().min(1).max(50).default(25),
      }),
    )
    .query(async ({ input }) => {
      const q = input.query?.trim() || "";
      const cat = input.category?.trim() || "";
      const cacheKey = `jobs:search:${q.toLowerCase()}:${cat.toLowerCase()}:${input.limit}`;
      const startedAt = Date.now();

      const { value, cache } = await withCache({
        key: cacheKey,
        ttlMs: 10 * 60 * 1000,
        fetcher: async () => {
          try {
            const resp = await REMOTIVE.get<RemotiveResponse>("/api/remote-jobs", {
              ...(q ? { search: q } : {}),
              ...(cat ? { category: cat } : {}),
              limit: input.limit,
            });

            const jobs = (resp.jobs ?? []).slice(0, input.limit).map(normalize);
            return { provider: "remotive.com", count: jobs.length, jobs };
          } catch (err: any) {
            throw providerError("Jobs provider failed.", {
              provider: "remotive.com",
              status: err?.status,
              url: err?.url,
            });
          }
        },
      });

      logInfo("provider_call", {
        domain: "jobs",
        endpoint: "search",
        cache,
        durationMs: Date.now() - startedAt,
      });
      return value;
    }),
});

