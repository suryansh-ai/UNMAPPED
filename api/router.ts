import { authRouter } from "./auth-router";
import { createRouter, publicQuery } from "./middleware";
import { datasetRouter } from "./dataset-router";
import { configRouter } from "./config-router";
import { skillsRouter } from "./skills-router";
import { riskRouter } from "./risk-router";
import { opportunityRouter } from "./opportunity-router";
import { adminRouter } from "./admin-router";
import { resourcesRouter } from "./resources-router";
import { financeRouter } from "./finance-router";
import { weatherRouter } from "./weather-router";
import { newsRouter } from "./news-router";
import { jobsRouter } from "./jobs-router";
import { worldbankRouter } from "./worldbank-router";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  auth: authRouter,
  dataset: datasetRouter,
  config: configRouter,
  skills: skillsRouter,
  risk: riskRouter,
  opportunity: opportunityRouter,
  admin: adminRouter,
  resources: resourcesRouter,
  finance: financeRouter,
  weather: weatherRouter,
  news: newsRouter,
  jobs: jobsRouter,
  worldbank: worldbankRouter,
});

export type AppRouter = typeof appRouter;
