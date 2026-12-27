import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { registerSchema } from "@/lib/validation";
import { enforceRateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/security";
import type { Prisma } from "@prisma/client";
import { normalizeMgPhone } from "@/lib/validation";
import { issueOtp } from "@/lib/otp";
import { dispatchLatestNotifications } from "@/lib/realtime/notifications";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await enforceRateLimit(`register:${ip}`, RATE_LIMITS.register);
  if (!rl.ok) return NextResponse.json({ error: "Maro loatra ny andrana. Andramo indray afaka fotoana fohy." }, { status: 429 });

  const body = await request.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message || "Angona tsy mety.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const data = parsed.data;
  const phone = normalizeMgPhone(data.phone);

  const existing = await prisma.user.findUnique({ where: { phone } });
  if (existing) {
    return NextResponse.json({ error: "Efa misy mampiasa io laharan-telefaona io." }, { status: 409 });
  }

  const freePlan = await prisma.subscriptionPlan.findUnique({ where: { code: "FREE" } });

  let createdUserId = "";

  const startedAt = new Date();
  try {
    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const user = await tx.user.create({
        data: {
          fullName: data.fullName.trim(),
          phone,
          passwordHash: await hashPassword(data.password),
          role: "USER",
          isPhoneVerified: false,
          region: data.region?.trim() || null,
          district: data.district?.trim() || null,
          commune: data.commune?.trim() || null,
          fokontany: data.fokontany.trim(),
          neighborhood: data.neighborhood?.trim() || null,
          address: data.address?.trim() || null,
        },
      });
      createdUserId = user.id;

      if (freePlan) {
        const start = new Date();
        const end = new Date(start);
        end.setDate(end.getDate() + (freePlan.durationDays ?? 30));
        await tx.subscription.create({
          data: {
            userId: user.id,
            planId: freePlan.id,
            status: "ACTIVE",
            startsAt: start,
            endsAt: end,
            remainingReservations: freePlan.monthlyQuota ?? 5,
          },
        });
      }

      await tx.notification.create({
        data: {
          userId: user.id,
          type: "REGISTRATION",
          titleMg: "Tongasoa eto amin'ny RANOTSIKA",
          messageMg: "Vita soa aman-tsara ny fisoratana anarana. Hamarino ny laharan-telefaonao izao.",
        },
      });
    });
  } catch {
    return NextResponse.json({ error: "Efa misy mampiasa io laharan-telefaona io na tsy voavonjy ny kaonty." }, { status: 409 });
  }
  await dispatchLatestNotifications(createdUserId, startedAt);

  let devCode: string | null = null;
  try {
    const otp = await issueOtp(createdUserId, phone, "VERIFY_ACCOUNT");
    devCode = otp.code ?? null;
  } catch {
    devCode = null;
  }

  return NextResponse.json({
    ok: true,
    verificationUrl: `/manamarina-kaonty?phone=${encodeURIComponent(phone)}`,
    devCode,
    message: "Vita ny fisoratana anarana. Hamarino ny laharan-telefaona.",
  });
}
