import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value && process.env.NODE_ENV === "production") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value ?? "";
}

function requiredAny(names: string[]): string {
  for (const name of names) {
    const value = process.env[name];
    if (value) {
      return value;
    }
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      `Missing required environment variable. Expected one of: ${names.join(", ")}`,
    );
  }

  return "";
}

export const env = {
  appId: requiredAny(["APP_ID", "VITE_APP_ID"]),
  appSecret: required("APP_SECRET"),
  isProduction: process.env.NODE_ENV === "production",
  databaseUrl: required("DATABASE_URL"),
  // Optional: only needed if you enable the Kimi OAuth flow.
  kimiAuthUrl: process.env.KIMI_AUTH_URL ?? process.env.VITE_KIMI_AUTH_URL ?? "",
  kimiOpenUrl: process.env.KIMI_OPEN_URL ?? "",
  ownerUnionId: process.env.OWNER_UNION_ID ?? "",
  ownerEmail: (process.env.OWNER_EMAIL ?? "").trim().toLowerCase(),
  googleClientId: requiredAny(["GOOGLE_CLIENT_ID", "VITE_GOOGLE_CLIENT_ID"]),
};
