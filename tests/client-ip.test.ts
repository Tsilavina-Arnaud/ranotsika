import { afterEach, describe, expect, it, vi } from "vitest";

async function getClientIp(headers: Record<string, string>) {
  vi.resetModules();
  const { getClientIp: fn } = await import("@/lib/security");
  return fn(new Request("http://localhost:3000/api/auth/login", { headers }));
}

describe("getClientIp", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("trusts Vercel forwarding headers when x-vercel-id is present", async () => {
    vi.stubEnv("TRUST_PROXY", "false");
    expect(await getClientIp({
      "x-vercel-id": "cdg1::abc",
      "x-vercel-forwarded-for": "203.0.113.10, 10.0.0.1",
      "x-forwarded-for": "198.51.100.99",
    })).toBe("203.0.113.10");
  });

  it("ignores spoofed forwarding headers without Vercel or TRUST_PROXY", async () => {
    vi.stubEnv("TRUST_PROXY", "false");
    expect(await getClientIp({
      "x-forwarded-for": "203.0.113.10",
      "x-real-ip": "198.51.100.99",
    })).toBeNull();
  });

  it("uses x-forwarded-for only when TRUST_PROXY is enabled", async () => {
    vi.stubEnv("TRUST_PROXY", "true");
    expect(await getClientIp({ "x-forwarded-for": "203.0.113.10, 10.0.0.1" })).toBe("203.0.113.10");
  });

  it("rejects malformed IPs", async () => {
    vi.stubEnv("TRUST_PROXY", "true");
    expect(await getClientIp({ "x-forwarded-for": "not-an-ip" })).toBeNull();
  });
});
