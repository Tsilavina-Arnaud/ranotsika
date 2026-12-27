import { redisCommand } from "@/lib/redis";

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export type RateLimitPolicy = {
  limit: number;
  windowMs: number;
  failClosed?: boolean;
};

export type RateLimitResult = {
  ok: boolean;
  remaining: number;
  retryAfterMs?: number;
  backend: "redis" | "memory";
  degraded?: boolean;
};

function memoryRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, backend: "memory" };
  }
  if (bucket.count >= limit) {
    return { ok: false, remaining: 0, retryAfterMs: bucket.resetAt - now, backend: "memory" };
  }
  bucket.count += 1;
  return { ok: true, remaining: limit - bucket.count, backend: "memory" };
}

export async function rateLimit(key: string, limit: number, windowMs: number, policy?: Partial<RateLimitPolicy>): Promise<RateLimitResult> {
  const failClosed = policy?.failClosed ?? false;
  const redisResult = await redisCommand(async (client) => {
    const now = Date.now();
    const bucketKey = `rl:${key}:${Math.floor(now / windowMs)}`;
    const count = await client.incr(bucketKey);
    if (count === 1) {
      await client.pExpire(bucketKey, windowMs);
    }
    const pttl = await client.pTTL(bucketKey);
    const retryAfterMs = pttl > 0 ? pttl : windowMs;
    return {
      ok: count <= limit,
      remaining: Math.max(0, limit - count),
      retryAfterMs: count <= limit ? undefined : retryAfterMs,
      backend: "redis" as const,
    };
  });

  if (redisResult) return redisResult;

  if (failClosed && process.env.REDIS_URL) {
    return { ok: false, remaining: 0, retryAfterMs: windowMs, backend: "memory", degraded: true };
  }

  return memoryRateLimit(key, limit, windowMs);
}

export async function enforceRateLimit(key: string, policy: RateLimitPolicy) {
  return rateLimit(key, policy.limit, policy.windowMs, policy);
}

export const RATE_LIMITS = {
  login: { limit: 10, windowMs: 10 * 60 * 1000, failClosed: true },
  register: { limit: 10, windowMs: 10 * 60 * 1000, failClosed: true },
  otpRequest: { limit: 3, windowMs: 10 * 60 * 1000, failClosed: true },
  otpVerify: { limit: 5, windowMs: 10 * 60 * 1000, failClosed: true },
  passwordReset: { limit: 5, windowMs: 10 * 60 * 1000, failClosed: true },
  reservation: { limit: 20, windowMs: 10 * 60 * 1000, failClosed: false },
  payment: { limit: 10, windowMs: 10 * 60 * 1000, failClosed: false },
  upload: { limit: 20, windowMs: 10 * 60 * 1000, failClosed: false },
  adminSensitive: { limit: 30, windowMs: 10 * 60 * 1000, failClosed: false },
} as const;
