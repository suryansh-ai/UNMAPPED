import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { HttpClient } from "./lib/http";
import { withCache } from "./lib/cache";
import { providerError } from "./lib/errors";
import { logInfo } from "./lib/log";

const GEOCODE = new HttpClient("https://geocoding-api.open-meteo.com");
const FORECAST = new HttpClient("https://api.open-meteo.com");

type GeocodeResponse = {
  results?: Array<{
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    country: string;
    country_code: string;
    admin1?: string;
    timezone?: string;
    population?: number;
  }>;
};

type ForecastResponse = {
  latitude: number;
  longitude: number;
  timezone: string;
  current?: Record<string, unknown>;
  current_units?: Record<string, unknown>;
  hourly?: Record<string, unknown>;
  hourly_units?: Record<string, unknown>;
  daily?: Record<string, unknown>;
  daily_units?: Record<string, unknown>;
};

export const weatherRouter = createRouter({
  geocode: publicQuery
    .input(z.object({ query: z.string().trim().min(2), limit: z.number().int().min(1).max(10).default(5) }))
    .query(async ({ input }) => {
      const q = input.query.trim();
      const cacheKey = `weather:geocode:${q.toLowerCase()}:${input.limit}`;
      const startedAt = Date.now();

      const { value, cache } = await withCache({
        key: cacheKey,
        ttlMs: 24 * 60 * 60 * 1000,
        fetcher: async () => {
          try {
            const resp = await GEOCODE.get<GeocodeResponse>("/v1/search", {
              name: q,
              count: input.limit,
              language: "en",
              format: "json",
            });

            const items = (resp.results ?? []).map((r) => ({
              id: r.id,
              name: r.name,
              country: r.country,
              countryCode: r.country_code,
              region: r.admin1 ?? null,
              latitude: r.latitude,
              longitude: r.longitude,
              timezone: r.timezone ?? null,
              population: r.population ?? null,
            }));

            return { provider: "open-meteo-geocoding", query: q, results: items };
          } catch (err: any) {
            throw providerError("Geocoding provider failed.", {
              provider: "open-meteo-geocoding",
              status: err?.status,
              url: err?.url,
            });
          }
        },
      });

      logInfo("provider_call", {
        domain: "weather",
        endpoint: "geocode",
        cache,
        durationMs: Date.now() - startedAt,
      });
      return value;
    }),

  current: publicQuery
    .input(z.object({ lat: z.number().finite(), lon: z.number().finite() }))
    .query(async ({ input }) => {
      const cacheKey = `weather:current:${input.lat.toFixed(4)}:${input.lon.toFixed(4)}`;
      const startedAt = Date.now();

      const { value, cache } = await withCache({
        key: cacheKey,
        ttlMs: 5 * 60 * 1000,
        fetcher: async () => {
          try {
            const resp = await FORECAST.get<ForecastResponse>("/v1/forecast", {
              latitude: input.lat,
              longitude: input.lon,
              current: "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m",
              timezone: "auto",
            });

            return {
              provider: "open-meteo",
              latitude: resp.latitude,
              longitude: resp.longitude,
              timezone: resp.timezone,
              current: resp.current ?? null,
              units: resp.current_units ?? null,
            };
          } catch (err: any) {
            throw providerError("Weather provider failed.", {
              provider: "open-meteo",
              status: err?.status,
              url: err?.url,
            });
          }
        },
      });

      logInfo("provider_call", {
        domain: "weather",
        endpoint: "current",
        cache,
        durationMs: Date.now() - startedAt,
      });
      return value;
    }),

  forecast: publicQuery
    .input(
      z.object({
        lat: z.number().finite(),
        lon: z.number().finite(),
        days: z.number().int().min(1).max(16).default(7),
      }),
    )
    .query(async ({ input }) => {
      const cacheKey = `weather:forecast:${input.lat.toFixed(4)}:${input.lon.toFixed(4)}:${input.days}`;
      const startedAt = Date.now();

      const { value, cache } = await withCache({
        key: cacheKey,
        ttlMs: 30 * 60 * 1000,
        fetcher: async () => {
          try {
            const resp = await FORECAST.get<ForecastResponse>("/v1/forecast", {
              latitude: input.lat,
              longitude: input.lon,
              forecast_days: input.days,
              hourly: "temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m",
              daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,sunrise,sunset",
              timezone: "auto",
            });

            return {
              provider: "open-meteo",
              latitude: resp.latitude,
              longitude: resp.longitude,
              timezone: resp.timezone,
              hourly: resp.hourly ?? null,
              hourlyUnits: resp.hourly_units ?? null,
              daily: resp.daily ?? null,
              dailyUnits: resp.daily_units ?? null,
            };
          } catch (err: any) {
            throw providerError("Weather provider failed.", {
              provider: "open-meteo",
              status: err?.status,
              url: err?.url,
            });
          }
        },
      });

      logInfo("provider_call", {
        domain: "weather",
        endpoint: "forecast",
        cache,
        durationMs: Date.now() - startedAt,
      });
      return value;
    }),
});

