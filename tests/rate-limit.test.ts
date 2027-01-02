import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { checkRateLimit, consumeRateLimit, resetRateLimits } from "@/lib/rate-limit";
import { getRedis } from "@/lib/redis";

const suffix = `${process.pid}-${randomUUID()}`;
const key = `rate-limit-test:${suffix}`;

afterAll(async () => {
  const client = await getRedis();
  if (client?.isOpen) {
    const keys = await client.keys(`rl:${key}*`);
    if (keys.length) await client.del(keys);
  }
});

describe("rate limiting", () => {
  it("counts atomically, keeps TTL, and exposes read-only checks", async () => {
    for (let i = 1; i <= 3; i += 1) {
      const result = await consumeRateLimit(key, 4, 60_000);
      expect(result.ok).toBe(true);
      expect(result.remaining).toBe(4 - i);
      expect(result.backend).toBe("redis");
    }
    const blocked = await consumeRateLimit(key, 4, 60_000);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterMs).toBeGreaterThan(0);

    const peek = await checkRateLimit(key, 4, 60_000);
    expect(peek.ok).toBe(false);
    const client = await getRedis();
    expect(client).not.toBeNull();
    const stored = await client!.keys(`rl:${key}*`);
    expect(stored).toHaveLength(1);
    const ttl = await client!.pTTL(stored[0]);
    expect(ttl).toBeGreaterThan(0);
    expect(ttl).toBeLessThanOrEqual(60_000);
  });

  it("resetRateLimits clears only login/register prefixes", async () => {
    const client = await getRedis();
    expect(client).not.toBeNull();
    const action = "login";
    const ip = `203.0.113.${(process.pid % 200) + 10}`;
    const phone = `032${String(process.pid).slice(-7)}`;
    const ipKey = `${action}:${ip}:${suffix}`;
    const phoneKey = `${action}-phone:${phone}:${suffix}`;
    await consumeRateLimit(ipKey, 10, 60_000);
    await consumeRateLimit(phoneKey, 10, 60_000);
    expect(await client!.keys(`rl:${ipKey}*`)).toHaveLength(1);
    expect(await client!.keys(`rl:${phoneKey}*`)).toHaveLength(1);
    await resetRateLimits(action, { ip, phone });
    expect(await client!.keys(`rl:${ipKey}*`)).toHaveLength(0);
    expect(await client!.keys(`rl:${phoneKey}*`)).toHaveLength(0);
  });
});
