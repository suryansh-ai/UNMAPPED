function nowIso() {
  return new Date().toISOString();
}

export function logInfo(event: string, data?: Record<string, unknown>) {
  console.log(JSON.stringify({ level: "info", ts: nowIso(), event, ...data }));
}

export function logWarn(event: string, data?: Record<string, unknown>) {
  console.warn(JSON.stringify({ level: "warn", ts: nowIso(), event, ...data }));
}

export function logError(event: string, data?: Record<string, unknown>) {
  console.error(JSON.stringify({ level: "error", ts: nowIso(), event, ...data }));
}

