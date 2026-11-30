import type { NextRequest } from "next/server";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface MemoryBucket {
  count: number;
  resetAt: number;
}

const globalForRateLimit = globalThis as unknown as {
  __akhiRateLimitStore?: Map<string, MemoryBucket>;
  __akhiRateLimitWarned?: boolean;
};

const memoryStore =
  globalForRateLimit.__akhiRateLimitStore ??
  (globalForRateLimit.__akhiRateLimitStore = new Map<string, MemoryBucket>());

function getUpstashConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (url && token) {
    return { url: url.replace(/\/+$/, ""), token };
  }
  if (process.env.NODE_ENV === "production" && !globalForRateLimit.__akhiRateLimitWarned) {
    globalForRateLimit.__akhiRateLimitWarned = true;
    console.warn(
      "[rate-limit] UPSTASH_REDIS_REST_URL/TOKEN not set; falling back to per-instance in-memory rate limiting."
    );
  }
  return null;
}

async function upstashPipeline(
  commands: Array<Array<string | number>>,
  config: { url: string; token: string }
): Promise<Array<{ result: unknown }>> {
  const response = await fetch(`${config.url}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(commands),
    cache: "no-store",
    signal: AbortSignal.timeout(2_500),
  });

  if (!response.ok) {
    throw new Error(`Upstash Redis error: ${response.status}`);
  }

  return (await response.json()) as Array<{ result: unknown }>;
}

/**
 * Extract client IP cleanly behind Vercel/Cloudflare/reverse proxies.
 */
export function getClientIp(request: NextRequest): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

function pruneExpiredMemoryBuckets(now: number) {
  if (memoryStore.size < 1000) return;
  for (const [k, v] of memoryStore.entries()) {
    if (v.resetAt <= now) {
      memoryStore.delete(k);
    }
  }
}

/**
 * Check whether a key has exceeded its rate limit without incrementing yet.
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const upstash = getUpstashConfig();
  if (upstash) {
    try {
      const results = await upstashPipeline(
        [
          ["GET", key],
          ["TTL", key],
        ],
        upstash
      );
      const count = Number(results[0]?.result ?? 0) || 0;
      const ttl = Number(results[1]?.result ?? -1);
      const retryAfterSeconds = ttl > 0 ? ttl : windowSeconds;
      return {
        allowed: count < limit,
        remaining: Math.max(0, limit - count),
        retryAfterSeconds,
      };
    } catch (err) {
      console.warn("Upstash rate limit check failed, falling back to memory:", err);
    }
  }

  const now = Date.now();
  const bucket = memoryStore.get(key);
  if (!bucket || bucket.resetAt <= now) {
    return {
      allowed: true,
      remaining: limit,
      retryAfterSeconds: windowSeconds,
    };
  }

  const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
  return {
    allowed: bucket.count < limit,
    remaining: Math.max(0, limit - bucket.count),
    retryAfterSeconds,
  };
}

/**
 * Record a failed attempt against a rate-limit key.
 */
export async function recordRateLimitAttempt(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const upstash = getUpstashConfig();
  if (upstash) {
    try {
      const incrRes = await upstashPipeline([["INCR", key]], upstash);
      const count = Number(incrRes[0]?.result ?? 1) || 1;
      if (count === 1) {
        await upstashPipeline([["EXPIRE", key, windowSeconds]], upstash);
      }
      const ttlRes = await upstashPipeline([["TTL", key]], upstash);
      const ttl = Number(ttlRes[0]?.result ?? windowSeconds);
      return {
        allowed: count <= limit,
        remaining: Math.max(0, limit - count),
        retryAfterSeconds: ttl > 0 ? ttl : windowSeconds,
      };
    } catch (err) {
      console.warn("Upstash rate limit increment failed, falling back to memory:", err);
    }
  }

  const now = Date.now();
  pruneExpiredMemoryBuckets(now);

  const existing = memoryStore.get(key);
  if (!existing || existing.resetAt <= now) {
    memoryStore.set(key, {
      count: 1,
      resetAt: now + windowSeconds * 1000,
    });
    return {
      allowed: 1 <= limit,
      remaining: Math.max(0, limit - 1),
      retryAfterSeconds: windowSeconds,
    };
  }

  existing.count += 1;
  const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
  return {
    allowed: existing.count <= limit,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSeconds,
  };
}

/**
 * Clear rate-limit counter after a successful login.
 */
export async function resetRateLimit(key: string): Promise<void> {
  memoryStore.delete(key);
  const upstash = getUpstashConfig();
  if (upstash) {
    try {
      await upstashPipeline([["DEL", key]], upstash);
    } catch {
      // ignore cleanup errors
    }
  }
}
