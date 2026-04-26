/**
 * UNMAPPED Database Seed Script
 * Usage: DATABASE_URL=sqlite:./unmapped.db npx tsx db/seed.ts
 */

import { getDb, closeDb } from "../api/queries/connection";
import { hashPassword } from "../api/lib/password";

async function seed() {
  console.log("🌱 Seeding UNMAPPED database...");

  const db = getDb() as any;

  // ─── 1. Admin User ─────────────────────────────────────────────────────────
  console.log("  → Creating admin user...");
  const adminPassword = await hashPassword("admin123");
  try {
    await db.insert({} as any).values({
      unionId: "admin@unmapped.dev",
      name: "Admin User",
      email: "admin@unmapped.dev",
      emailNormalized: "admin@unmapped.dev",
      passwordHash: adminPassword,
      role: "admin",
    });
  } catch {
    console.log("    Admin user already exists or table not ready");
  }

  console.log("✅ Seed attempt complete!");
  console.log("");
  console.log("📋 Next steps:");
  console.log("   1. Run the dev server: npm run dev");
  console.log("   2. Visit http://localhost:5173");
  console.log("   3. Sign in with: admin@unmapped.dev / admin123");
  console.log("");
  console.log("🎉 Or use DEMO MODE: click 'Use Demo Mode' on the login page");

  closeDb();
  process.exit(0);
}

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
