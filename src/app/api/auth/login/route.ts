import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { loginSchema } from "@/lib/validation";
import { createSessionToken, destinationForSession, registerSession, setSessionCookie } from "@/lib/auth";
import { checkRateLimit, consumeRateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/security";

const INVALID_CREDENTIALS = "Diso ny laharan-telefaona na ny tenimiafina.";
const TOO_MANY_ATTEMPTS = "Maro loatra ny andrana. Andramo indray afaka fotoana fohy.";

function rateLimitResponse(message: string, retryAfterMs?: number) {
  const headers = retryAfterMs ? { "retry-after": String(Math.max(1, Math.ceil(retryAfterMs / 1000))) } : undefined;
  return NextResponse.json({ error: message }, { status: 429, headers });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Angona tsy feno." }, { status: 400 });
  }

  const phone = parsed.data.phone;
  const ip = getClientIp(request);
  const phoneKey = `login-phone:${phone}`;
  const ipKey = ip ? `login:${ip}` : null;

  const [phoneRl, ipRl] = await Promise.all([
    checkRateLimit(phoneKey, RATE_LIMITS.login.limit, RATE_LIMITS.login.windowMs, RATE_LIMITS.login),
    ipKey ? checkRateLimit(ipKey, RATE_LIMITS.login.limit, RATE_LIMITS.login.windowMs, RATE_LIMITS.login) : Promise.resolve(null),
  ]);
  if (!phoneRl.ok) {
    return rateLimitResponse("Maro loatra ny andrana ao amin'io laharan-telefaona io. Andramo indray afaka fotoana fohy.", phoneRl.retryAfterMs);
  }
  if (ipRl && !ipRl.ok) return rateLimitResponse(TOO_MANY_ATTEMPTS, ipRl.retryAfterMs);

  const user = await prisma.user.findUnique({ where: { phone } });
  const fail = async (response: NextResponse) => {
    await Promise.all([
      consumeRateLimit(phoneKey, RATE_LIMITS.login.limit, RATE_LIMITS.login.windowMs, RATE_LIMITS.login),
      ipKey ? consumeRateLimit(ipKey, RATE_LIMITS.login.limit, RATE_LIMITS.login.windowMs, RATE_LIMITS.login) : Promise.resolve(null),
    ]);
    return response;
  };

  if (!user || user.deletedAt || user.status !== "ACTIVE") {
    return fail(NextResponse.json({ error: INVALID_CREDENTIALS }, { status: 401 }));
  }
  if (!user.isPhoneVerified) {
    return fail(NextResponse.json({
      error: "Tsy voamarina mbola ny kaontinao.",
      verificationUrl: `/manamarina-kaonty?phone=${encodeURIComponent(user.phone)}`,
    }, { status: 403 }));
  }

  const ok = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!ok) {
    return fail(NextResponse.json({ error: INVALID_CREDENTIALS }, { status: 401 }));
  }

  const token = await createSessionToken({
    sub: user.id,
    role: user.role,
    phone: user.phone,
    name: user.fullName,
  });

  await registerSession(user.id, token);

  const res = NextResponse.json({
    ok: true,
    redirectTo: destinationForSession(user),
  });
  setSessionCookie(res, token, request);
  return res;
}
