/**
 * SQLite fallback connection for local development.
 * When DATABASE_URL is not set or points to a sqlite file,
 * this module provides a better-sqlite3 database instance.
 */
import { createRequire } from "module";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "@db/schema";

type SQLiteDatabase = {
  pragma(source: string, options?: unknown): unknown;
  close(): void;
};

type SQLiteDatabaseConstructor = new (filename?: string, options?: unknown) => SQLiteDatabase;

const require = createRequire(import.meta.url);
const Database = require("better-sqlite3") as SQLiteDatabaseConstructor;

let sqliteDb: ReturnType<typeof drizzle<typeof schema>> | null = null;
let rawDb: SQLiteDatabase | null = null;

export function getSQLiteDb() {
  if (sqliteDb) return sqliteDb;

  const dbPath = process.env.DATABASE_URL?.startsWith("sqlite:")
    ? process.env.DATABASE_URL.replace("sqlite:", "")
    : "./unmapped.db";

  rawDb = new Database(dbPath);
  rawDb.pragma("journal_mode = WAL");

  sqliteDb = drizzle(rawDb, { schema });
  return sqliteDb;
}

export function getRawSQLite() {
  if (!rawDb) getSQLiteDb();
  return rawDb!;
}

export function closeSQLite() {
  if (rawDb) {
    rawDb.close();
    rawDb = null;
    sqliteDb = null;
  }
}
