import { createHash } from "node:crypto";
import { deleteRateLimitKeys, redisCommand } from "@/lib/redis";
import { log } from "@/lib/logger";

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

const INCR_WITH_TTL = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
local ttl = redis.call('PTTL', KEYS[1])
return {count, ttl}
`;

const GET_WITH_TTL = `
local count = tonumber(redis.call('GET', KEYS[1]) or '0')
local ttl = redis.call('PTTL', KEYS[1])
return {count, ttl}
`;

function keyFingerprint(key: string) {
  return createHash("sha256").update(key).digest("hex").slice(0, 12);
}

function pruneMemoryBuckets(now: number) {
  if (buckets.size > 5000) {
    for (const [entry, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(entry);
    }
  }
}

function toResult(count: number, ttlMs: number, limit: number, windowMs: number, backend: "redis" | "memory"): RateLimitResult {
  const retryAfterMs = ttlMs > 0 ? ttlMs : windowMs;
  return {
    ok: count < limit,
    remaining: Math.max(0, limit - count),
    retryAfterMs: count >= limit ? retryAfterMs : undefined,
    backend,
  };
}

function bucketFor(key: string, windowMs: number) {
  const now = Date.now();
  pruneMemoryBuckets(now);
  const bucketKey = `${key}:${Math.floor(now / windowMs)}`;
  const bucket = buckets.get(bucketKey);
  if (!bucket || bucket.resetAt <= now) return { bucketKey, count: 0, ttlMs: windowMs, now };
  return { bucketKey, count: bucket.count, ttlMs: bucket.resetAt - now, now };
}

async function redisCounters(script: string, key: string, limit: number, windowMs: number, policy?: Partial<RateLimitPolicy>): Promise<RateLimitResult | null> {
  const bucketKey = `rl:${key}:${Math.floor(Date.now() / windowMs)}`;
  const result = await redisCommand(async (client) => {
    const [count, pttl] = (await client.eval(script, {
      keys: [bucketKey],
      arguments: [String(windowMs)],
    })) as [number, number];
    return toResult(Number(count), Number(pttl), limit, windowMs, "redis");
  });
  if (!result) {
    log("warn", "rate_limit_redis_degraded", {
      key: keyFingerprint(key),
      failClosed: policy?.failClosed ?? false,
      fallback: "local_memory",
    });
  }
  return result;
}

function memoryCounters(key: string, limit: number, windowMs: number, increment: boolean): RateLimitResult {
  const { bucketKey, count, ttlMs, now } = bucketFor(key, windowMs);
  if (increment) {
    const next = count + 1;
    buckets.set(bucketKey, { count: next, resetAt: now + ttlMs });
    return toResult(next, ttlMs, limit, windowMs, "memory");
  }
  return toResult(count, ttlMs, limit, windowMs, "memory");
}

export async function checkRateLimit(key: string, limit: number, windowMs: number, policy?: Partial<RateLimitPolicy>): Promise<RateLimitResult> {
  const redisResult = await redisCounters(GET_WITH_TTL, key, limit, windowMs, policy);
  if (redisResult) return redisResult;
  return { ...memoryCounters(key, limit, windowMs, false), degraded: true };
}

export async function consumeRateLimit(key: string, limit: number, windowMs: number, policy?: Partial<RateLimitPolicy>): Promise<RateLimitResult> {
  const redisResult = await redisCounters(INCR_WITH_TTL, key, limit, windowMs, policy);
  if (redisResult) return redisResult;
  return { ...memoryCounters(key, limit, windowMs, true), degraded: true };
}

export async function rateLimit(key: string, limit: number, windowMs: number, policy?: Partial<RateLimitPolicy>): Promise<RateLimitResult> {
  return consumeRateLimit(key, limit, windowMs, policy);
}

export async function enforceRateLimit(key: string, policy: RateLimitPolicy) {
  return rateLimit(key, policy.limit, policy.windowMs, policy);
}

export async function resetRateLimits(
  action: "login" | "register",
  target: { ip?: string | null; phone?: string },
) {
  const prefixes: string[] = [];
  if (target.ip) prefixes.push(`rl:${action}:${target.ip}:`);
  if (target.phone) prefixes.push(`rl:${action}-phone:${target.phone}:`);
  if (prefixes.length === 0) return 0;
  return deleteRateLimitKeys(prefixes);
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
