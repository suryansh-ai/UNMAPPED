export type DemoAuthUser = {
  id: number;
  unionId: string;
  name: string;
  email: string | null;
  avatar: string | null;
  role: "user" | "admin";
};

export const DEMO_ADMIN_AUTH_USER: DemoAuthUser = {
  id: -1,
  unionId: "demo-admin-account",
  name: "Amina Patel",
  email: "amina.patel@unmapped.demo",
  avatar: null,
  role: "admin",
};

export const DEMO_NORMAL_AUTH_USER: DemoAuthUser = {
  id: -2,
  unionId: "demo-user-account",
  name: "Jordan Kim",
  email: "jordan.kim@unmapped.demo",
  avatar: null,
  role: "user",
};

const DEMO_AUTH_STORAGE_KEY = "demo-auth-user";
export const DEMO_AUTH_CHANGED_EVENT = "demo-auth-changed";

function safeJsonParse(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export function getInitials(name: string | null | undefined): string {
  if (!name) {
    return "DU";
  }

  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (parts.length === 0) {
    return "DU";
  }

  return parts
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "DU";
}

function isDemoAuthUser(value: unknown): value is DemoAuthUser {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "number" &&
    typeof candidate.unionId === "string" &&
    typeof candidate.name === "string" &&
    (typeof candidate.email === "string" || candidate.email === null) &&
    (typeof candidate.avatar === "string" || candidate.avatar === null) &&
    (candidate.role === "user" || candidate.role === "admin")
  );
}

export function getDemoAuthUser(): DemoAuthUser | null {
  const raw = localStorage.getItem(DEMO_AUTH_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  const parsed = safeJsonParse(raw);
  if (!isDemoAuthUser(parsed)) {
    localStorage.removeItem(DEMO_AUTH_STORAGE_KEY);
    return null;
  }

  // Upgrade legacy demo users to admin so full demo navigation works.
  if (parsed.unionId === "demo-user" && parsed.role !== "admin") {
    const upgraded: DemoAuthUser = { ...parsed, role: "admin" };
    localStorage.setItem(DEMO_AUTH_STORAGE_KEY, JSON.stringify(upgraded));
    return upgraded;
  }

  return parsed;
}

export function setDemoAuthUser(user: DemoAuthUser) {
  localStorage.setItem(DEMO_AUTH_STORAGE_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event(DEMO_AUTH_CHANGED_EVENT));
}

export function clearDemoAuthUser() {
  localStorage.removeItem(DEMO_AUTH_STORAGE_KEY);
  window.dispatchEvent(new Event(DEMO_AUTH_CHANGED_EVENT));
}

export function createDemoAuthUser(name?: string, email?: string): DemoAuthUser {
  const cleanedName = name?.trim();

  return {
    id: -1,
    unionId: "demo-user",
    name: cleanedName && cleanedName.length > 0 ? cleanedName : "Demo User",
    email: email?.trim() ? email.trim() : "demo@example.com",
    avatar: null,
    role: "admin",
  };
}

export function createPreciseDemoAuthUser(role: DemoAuthUser["role"]): DemoAuthUser {
  return role === "admin" ? { ...DEMO_ADMIN_AUTH_USER } : { ...DEMO_NORMAL_AUTH_USER };
}
