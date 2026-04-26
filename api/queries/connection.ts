import { createRequire } from "module";
import { drizzle as drizzleMySQL } from "drizzle-orm/mysql2";
import { drizzle as drizzleSQLite } from "drizzle-orm/better-sqlite3";
import { env } from "../lib/env";
import * as schema from "@db/schema";
import * as relations from "@db/relations";

const fullSchema = { ...schema, ...relations };

type DbInstance =
  | ReturnType<typeof drizzleMySQL<typeof fullSchema>>
  | ReturnType<typeof drizzleSQLite<typeof fullSchema>>;

type SQLiteDatabase = {
  pragma(source: string, options?: unknown): unknown;
  close(): void;
};

type SQLiteDatabaseConstructor = new (filename?: string, options?: unknown) => SQLiteDatabase;

const require = createRequire(import.meta.url);
const Database = require("better-sqlite3") as SQLiteDatabaseConstructor;

let instance: DbInstance;
let rawSQLite: SQLiteDatabase | null = null;

function isSQLiteUrl(url: string | undefined): boolean {
  return !url || url.startsWith("sqlite:") || url.includes(".db");
}

export function getDb(): any {
  if (instance) return instance;

  if (isSQLiteUrl(env.databaseUrl)) {
    const dbPath = env.databaseUrl?.startsWith("sqlite:")
      ? env.databaseUrl.replace("sqlite:", "")
      : "./unmapped.db";

    rawSQLite = new Database(dbPath);
    rawSQLite.pragma("journal_mode = WAL");

    instance = drizzleSQLite(rawSQLite, { schema: fullSchema });
  } else {
    instance = drizzleMySQL(env.databaseUrl, {
      mode: "planetscale",
      schema: fullSchema,
    });
  }
  return instance;
}

export function closeDb() {
  if (rawSQLite) {
    rawSQLite.close();
    rawSQLite = null;
    instance = undefined as unknown as DbInstance;
  }
}
