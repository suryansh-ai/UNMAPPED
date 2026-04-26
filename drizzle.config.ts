import "dotenv/config";
import { defineConfig } from "drizzle-kit";

const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
const connectionString = env?.DATABASE_URL ?? "sqlite:./unmapped.db";
const isSQLite = connectionString.startsWith("sqlite:") || connectionString.includes(".db");

export default defineConfig({
  schema: "./db/schema.ts",
  out: "./db/migrations",
  dialect: isSQLite ? "sqlite" : "mysql",
  dbCredentials: isSQLite
    ? { url: connectionString.replace("sqlite:", "") }
    : { url: connectionString },
});
