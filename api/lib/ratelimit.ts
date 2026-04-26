type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();

function getClientIp(req: Request) {
  const h = req.headers;
  const forwarded = h.get("x-forwarded-for") || h.get("X-Forwarded-For");
  if (forwarded) return forwarded.split(",")[0].trim();
  return h.get("x-real-ip") || h.get("cf-connecting-ip") || "unknown";
}

export function rateLimit(opts: {
  req: Request;
  key: string;
  limit: number;
  windowMs: number;
}): { ok: boolean; remaining: number; resetInMs: number; id: string } {
  const ip = getClientIp(opts.req);
  const id = `${ip}:${opts.key}`;
  const now = Date.now();
  const existing = buckets.get(id);

  if (!existing || now >= existing.resetAt) {
    const bucket: Bucket = { count: 1, resetAt: now + opts.windowMs };
    buckets.set(id, bucket);
    return { ok: true, remaining: Math.max(0, opts.limit - bucket.count), resetInMs: opts.windowMs, id };
  }

  existing.count += 1;
  const remaining = Math.max(0, opts.limit - existing.count);
  const ok = existing.count <= opts.limit;
  return { ok, remaining, resetInMs: Math.max(0, existing.resetAt - now), id };
}

