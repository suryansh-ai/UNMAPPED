import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { HttpClient } from "./lib/http";
import { withCache } from "./lib/cache";
import { providerError } from "./lib/errors";
import { logInfo, logWarn } from "./lib/log";

const EXCHANGE = new HttpClient("https://open.er-api.com");

type ExchangeRateResponse = {
  result: "success" | "error";
  base_code: string;
  time_last_update_unix?: number;
  rates: Record<string, number>;
  "error-type"?: string;
};

export const financeRouter = createRouter({
  rates: publicQuery
    .input(z.object({ base: z.string().trim().min(3).max(3).default("USD") }).optional())
    .query(async ({ input }) => {
      const base = (input?.base ?? "USD").toUpperCase();
      const cacheKey = `finance:rates:${base}`;
      const startedAt = Date.now();

      const { value, cache } = await withCache({
        key: cacheKey,
        ttlMs: 10 * 60 * 1000,
        fetcher: async () => {
          try {
            const resp = await EXCHANGE.get<ExchangeRateResponse>(`/v6/latest/${encodeURIComponent(base)}`, undefined, {
              timeout: 12000,
            });
            if (resp.result !== "success" || !resp.rates) {
              throw new Error(resp["error-type"] || "provider_error");
            }
            return {
              provider: "open.er-api.com",
              base,
              asOf: resp.time_last_update_unix ? new Date(resp.time_last_update_unix * 1000).toISOString() : null,
              rates: resp.rates,
            };
          } catch (err: any) {
            throw providerError("Exchange rate provider failed.", {
              provider: "open.er-api.com",
              status: err?.status,
              url: err?.url,
            });
          }
        },
      });

      logInfo("provider_call", {
        domain: "finance",
        endpoint: "rates",
        base,
        cache,
        durationMs: Date.now() - startedAt,
      });

      return value;
    }),

  convert: publicQuery
    .input(
      z.object({
        amount: z.number().finite(),
        from: z.string().trim().min(3).max(3),
        to: z.string().trim().min(3).max(3),
      }),
    )
    .query(async ({ input }) => {
      const from = input.from.toUpperCase();
      const to = input.to.toUpperCase();

      if (input.amount < 0) {
        logWarn("bad_request", { domain: "finance", endpoint: "convert", reason: "amount_negative" });
      }

      const cacheKey = `finance:convert:${from}:${to}`;
      const startedAt = Date.now();

      const { value, cache } = await withCache({
        key: cacheKey,
        ttlMs: 10 * 60 * 1000,
        fetcher: async () => {
          try {
            const resp = await EXCHANGE.get<ExchangeRateResponse>(`/v6/latest/${encodeURIComponent(from)}`, undefined, {
              timeout: 12000,
            });
            if (resp.result !== "success" || !resp.rates) {
              throw new Error(resp["error-type"] || "provider_error");
            }
            const rate = resp.rates[to];
            if (!rate || !Number.isFinite(rate)) {
              throw new Error("unsupported_pair");
            }
            return {
              provider: "open.er-api.com",
              from,
              to,
              rate,
              asOf: resp.time_last_update_unix ? new Date(resp.time_last_update_unix * 1000).toISOString() : null,
            };
          } catch (err: any) {
            throw providerError("Currency conversion is unavailable for the requested pair.", {
              provider: "open.er-api.com",
              status: err?.status,
              url: err?.url,
            });
          }
        },
      });

      logInfo("provider_call", {
        domain: "finance",
        endpoint: "convert",
        from,
        to,
        cache,
        durationMs: Date.now() - startedAt,
      });

      const rate = value.rate;
      if (!rate || !Number.isFinite(rate)) {
        throw providerError("Currency conversion is unavailable for the requested pair.", {
          provider: "open.er-api.com",
        });
      }

      const converted = Number((input.amount * rate).toFixed(6));
      return {
        provider: value.provider,
        from,
        to,
        amount: input.amount,
        rate,
        converted,
        asOf: value.asOf,
      };
    }),
});

