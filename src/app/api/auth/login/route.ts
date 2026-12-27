import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { loginSchema } from "@/lib/validation";
import { createSessionToken, registerSession, setSessionCookie } from "@/lib/auth";
import { enforceRateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/security";

function redirectForRole(role: string) {
  if (role === "SUPER_ADMIN") return "/admin";
  if (role === "MANAGER") return "/mpitantana";
  return "/app";
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await enforceRateLimit(`login:${ip}`, RATE_LIMITS.login);
  if (!rl.ok) return NextResponse.json({ error: "Maro loatra ny andrana. Andramo indray afaka fotoana fohy." }, { status: 429 });

  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Angona tsy feno." }, { status: 400 });
  }

  const phone = parsed.data.phone;
  const phoneRl = await enforceRateLimit(`login-phone:${phone}`, RATE_LIMITS.login);
  if (!phoneRl.ok) return NextResponse.json({ error: "Maro loatra ny andrana ao amin'io laharan-telefaona io. Andramo indray afaka fotoana fohy." }, { status: 429 });

  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user || user.deletedAt || user.status !== "ACTIVE") {
    return NextResponse.json({ error: "Diso ny laharan-telefaona na ny tenimiafina." }, { status: 401 });
  }
  if (!user.isPhoneVerified) {
    return NextResponse.json({
      error: "Tsy voamarina mbola ny kaontinao.",
      verificationUrl: `/manamarina-kaonty?phone=${encodeURIComponent(user.phone)}`,
    }, { status: 403 });
  }

  const ok = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!ok) {
    return NextResponse.json({ error: "Diso ny laharan-telefaona na ny tenimiafina." }, { status: 401 });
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
    redirectTo: user.mustChangePassword ? "/ovaina-tenimiafina" : redirectForRole(user.role),
  });
  setSessionCookie(res, token);
  return res;
}
