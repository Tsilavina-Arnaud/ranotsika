import { createHmac, timingSafeEqual } from "node:crypto";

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

import { env } from "@/lib/env";

export function getClientIp(request: Request) {
  if (env.TRUST_PROXY) {
    const forwarded = request.headers.get("x-forwarded-for");
    if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
    const real = request.headers.get("x-real-ip");
    return real?.trim() || "unknown";
  }
  return "unknown";
}
