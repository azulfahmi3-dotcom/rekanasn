interface MemoryEntry {
  value: string;
  expiresAt: number;
}

const memoryCache = new Map<string, MemoryEntry>();
const MAX_MEMORY_ENTRIES = 200;

function pruneMemoryCache() {
  if (memoryCache.size <= MAX_MEMORY_ENTRIES) return;
  const now = Date.now();
  for (const [key, entry] of memoryCache.entries()) {
    if (entry.expiresAt <= now) {
      memoryCache.delete(key);
    }
  }
  if (memoryCache.size > MAX_MEMORY_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey) memoryCache.delete(oldestKey);
  }
}

/**
 * Short-TTL Cache helper (Upstash Redis REST jika dikonfigurasi,
 * fallback otomatis ke in-memory TTL cache per instance).
 */
export async function cacheGetJson<T>(key: string): Promise<T | null> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (redisUrl && redisToken) {
    try {
      const res = await fetch(`${redisUrl}/get/${encodeURIComponent(key)}`, {
        headers: { Authorization: `Bearer ${redisToken}` },
        cache: "no-store",
      });
      if (res.ok) {
        const body = (await res.json()) as { result?: string | null };
        if (typeof body.result === "string") {
          return JSON.parse(body.result) as T;
        }
      }
    } catch {
      // Fallback ke memory cache jika Redis timeout
    }
  }

  const local = memoryCache.get(key);
  if (!local) return null;
  if (local.expiresAt <= Date.now()) {
    memoryCache.delete(key);
    return null;
  }
  return JSON.parse(local.value) as T;
}

export async function cacheSetJson(
  key: string,
  value: unknown,
  ttlSeconds = 45
): Promise<void> {
  const serialized = JSON.stringify(value);
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (redisUrl && redisToken) {
    try {
      await fetch(
        `${redisUrl}/setex/${encodeURIComponent(key)}/${Math.max(5, ttlSeconds)}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${redisToken}`,
            "Content-Type": "application/json",
          },
          body: serialized,
          cache: "no-store",
        }
      );
    } catch {
      // Lanjut simpan ke memory cache
    }
  }

  pruneMemoryCache();
  memoryCache.set(key, {
    value: serialized,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

export async function cacheDeletePrefix(prefix: string): Promise<void> {
  for (const key of memoryCache.keys()) {
    if (key.startsWith(prefix)) {
      memoryCache.delete(key);
    }
  }
}
