type CacheEntry<T> = {
  value: T;
  expiresAt: number;
};

export class TtlCache {
  private store = new Map<string, CacheEntry<unknown>>();
  private maxEntries: number;

  constructor(opts?: { maxEntries?: number }) {
    this.maxEntries = opts?.maxEntries ?? 500;
  }

  get<T>(key: string): T | undefined {
    const entry = this.store.get(key) as CacheEntry<T> | undefined;
    if (!entry) return undefined;
    if (Date.now() >= entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set<T>(key: string, value: T, ttlMs: number) {
    if (this.store.size >= this.maxEntries) {
      // basic FIFO eviction
      const firstKey = this.store.keys().next().value as string | undefined;
      if (firstKey) this.store.delete(firstKey);
    }
    this.store.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  delete(key: string) {
    this.store.delete(key);
  }
}

export const apiCache = new TtlCache({ maxEntries: 1000 });

export async function withCache<T>(opts: {
  key: string;
  ttlMs: number;
  fetcher: () => Promise<T>;
}): Promise<{ value: T; cache: "hit" | "miss" }> {
  const cached = apiCache.get<T>(opts.key);
  if (cached !== undefined) return { value: cached, cache: "hit" };
  const value = await opts.fetcher();
  apiCache.set(opts.key, value, opts.ttlMs);
  return { value, cache: "miss" };
}

