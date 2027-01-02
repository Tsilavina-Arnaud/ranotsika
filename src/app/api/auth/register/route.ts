import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureActiveSubscription } from "@/lib/subscriptions";
import { hashPassword } from "@/lib/password";
import { registerSchema, normalizeMgPhone } from "@/lib/validation";
import { consumeRateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/security";
import { scheduleLatestNotifications } from "@/lib/realtime/notifications";
import { log } from "@/lib/logger";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message || "Angona tsy mety.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const data = parsed.data;
  const phone = normalizeMgPhone(data.phone);
  const ip = getClientIp(request);
  const ipKey = ip ? `register:${ip}` : null;
  const phoneKey = `register-phone:${phone}`;

  const [ipRl, phoneRl] = await Promise.all([
    ipKey ? consumeRateLimit(ipKey, RATE_LIMITS.register.limit, RATE_LIMITS.register.windowMs, RATE_LIMITS.register) : Promise.resolve(null),
    consumeRateLimit(phoneKey, RATE_LIMITS.register.limit, RATE_LIMITS.register.windowMs, RATE_LIMITS.register),
  ]);
  if (ipRl && !ipRl.ok) {
    return NextResponse.json(
      { error: "Maro loatra ny andrana. Andramo indray afaka fotoana fohy." },
      { status: 429, headers: { "retry-after": String(Math.max(1, Math.ceil((ipRl.retryAfterMs ?? 0) / 1000))) } },
    );
  }
  if (!phoneRl.ok) {
    return NextResponse.json(
      { error: "Maro loatra ny andrana ao amin'io laharan-telefaona io. Andramo indray afaka fotoana fohy." },
      { status: 429, headers: { "retry-after": String(Math.max(1, Math.ceil((phoneRl.retryAfterMs ?? 0) / 1000))) } },
    );
  }

  const existing = await prisma.user.findUnique({ where: { phone }, select: { id: true } });
  if (existing) {
    return NextResponse.json({ error: "Efa misy mampiasa io laharan-telefaona io." }, { status: 409 });
  }

  const passwordHash = await hashPassword(data.password);
  const startedAt = new Date();
  let createdUserId = "";
  let staffIds: string[] = [];

  try {
    await prisma.$transaction(async (tx) => {
      const staff = await tx.user.findMany({
        where: { role: { in: ["MANAGER", "SUPER_ADMIN"] }, status: "ACTIVE", deletedAt: null },
        select: { id: true },
      });
      staffIds = staff.map((member) => member.id);

      const user = await tx.user.create({
        data: {
          fullName: data.fullName.trim(),
          phone,
          passwordHash,
          role: "USER",
          isPhoneVerified: true,
          region: data.region?.trim() || null,
          district: data.district?.trim() || null,
          commune: data.commune?.trim() || null,
          fokontany: data.fokontany.trim(),
          neighborhood: data.neighborhood?.trim() || null,
          address: data.address?.trim() || null,
        },
      });
      createdUserId = user.id;

      await ensureActiveSubscription(user.id, tx);

      await tx.notification.create({
        data: {
          userId: user.id,
          type: "REGISTRATION",
          titleMg: "Tongasoa eto amin'ny RANOTSIKA",
          messageMg: "Vita soa aman-tsara ny fisoratana anarana. Afaka miditra amin’ny kaontinao izao ianao.",
        },
      });

      if (staffIds.length > 0) {
        await tx.notification.createMany({
          data: staffIds.map((staffId) => ({
            userId: staffId,
            type: "REGISTRATION" as const,
            titleMg: "Mpampiasa vaovao",
            messageMg: `${data.fullName.trim()} (${phone}) dia nisoratra anarana.`,
            metadata: { userId: user.id },
          })),
        });
      }
    }, { timeout: 15000 });
  } catch (error) {
    log("warn", "register_transaction_failed", { message: error instanceof Error ? error.message.slice(0, 200) : "unknown" });
    return NextResponse.json({ error: "Efa misy mampiasa io laharan-telefaona io na tsy voavonjy ny kaonty." }, { status: 409 });
  }

  scheduleLatestNotifications(createdUserId, startedAt);
  for (const staffId of staffIds) scheduleLatestNotifications(staffId, startedAt);

  return NextResponse.json({
    ok: true,
    redirectTo: `/miditra?vaovao=1&phone=${encodeURIComponent(phone)}`,
    message: "Vita ny fisoratana anarana. Afaka miditra amin’ny kaontinao izao ianao.",
  });
}
