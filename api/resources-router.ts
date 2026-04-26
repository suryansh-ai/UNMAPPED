import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import {
  fetchEducationSignals,
  fetchLaborMarketSignals,
  getResourceCatalog,
  resolveCountryProfile,
} from "./lib/public-data";

export const resourcesRouter = createRouter({
  catalog: publicQuery.query(() => {
    return {
      sources: getResourceCatalog(),
    };
  }),

  countryProfile: publicQuery
    .input(z.object({ country: z.string().min(2) }))
    .query(async ({ input }) => {
      const profile = await resolveCountryProfile(input.country);
      return {
        source: profile ? "REST Countries" : "Unavailable",
        country: profile,
      };
    }),

  educationSignals: publicQuery
    .input(z.object({ country: z.string().min(2) }))
    .query(async ({ input }) => {
      const result = await fetchEducationSignals(input.country);
      return result ?? { source: "World Bank Open Data", country: null, data: [] };
    }),

  laborSignals: publicQuery
    .input(z.object({ country: z.string().min(2) }))
    .query(async ({ input }) => {
      const result = await fetchLaborMarketSignals(input.country);
      return result ?? { source: "World Bank Open Data", country: null, data: [] };
    }),
});
