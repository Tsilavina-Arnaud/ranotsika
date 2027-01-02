import { createHmac, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import { env } from "@/lib/env";

export function signPayload(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export function verifySignature(payload: string, signature: string, secret: string) {
  const expected = signPayload(payload, secret);
  const a = Buffer.from(expected);
  const b = Buffer.from(signature || "");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function parseIp(value: string | null): string | null {
  if (!value) return null;
  const candidate = value.split(",")[0]?.trim();
  return candidate && isIP(candidate) !== 0 ? candidate : null;
}

export function getClientIp(request: Request): string | null {
  if (request.headers.has("x-vercel-id")) {
    return parseIp(request.headers.get("x-vercel-forwarded-for")) ?? parseIp(request.headers.get("x-real-ip"));
  }
  if (env.TRUST_PROXY) {
    return parseIp(request.headers.get("x-forwarded-for")) ?? parseIp(request.headers.get("x-real-ip"));
  }
  return null;
}
