import { createHash, randomInt, randomUUID } from "node:crypto";
import type { NotificationType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { env, isProductionEnv } from "@/lib/env";
import { scheduleLatestNotifications } from "./realtime/notifications";

export type OtpPurpose = "VERIFY_ACCOUNT" | "RESET_PASSWORD";

const ttlMs = 5 * 60 * 1000;
const maxAttempts = 5;
const resendCooldownMs = 60 * 1000;

function hashOtp(code: string, salt: string) {
  return createHash("sha256").update(`${salt}:${code}`).digest("hex");
}

function notificationFor(purpose: OtpPurpose): { type: NotificationType; titleMg: string; messageMg: string } {
  if (purpose === "RESET_PASSWORD") {
    return { type: "PASSWORD_RESET", titleMg: "Kaody hamerenana tenimiafina", messageMg: "Ny kaody dia voatahiry ao amin'ny hetsika. Adio azo jerena eto ny /app/fampandrenesana." };
  }
  return { type: "REGISTRATION", titleMg: "Kaody fanamarinana kaonty", messageMg: "Ny kaody dia voatahiry ao amin'ny hetsika. Adio azo jerena eto ny /app/fampandrenesana." };
}

type OtpToken = { id: string; salt: string; tokenHash: string; attemptCount: number; maxAttempts: number; lastSentAt: Date; expiresAt: Date };

async function getLatest(userId: string, purpose: OtpPurpose): Promise<OtpToken | null> {
  if (purpose === "RESET_PASSWORD") {
    return (await prisma.passwordResetToken.findFirst({ where: { userId, consumedAt: null }, orderBy: { createdAt: "desc" } })) as OtpToken | null;
  }
  return (await prisma.verificationToken.findFirst({ where: { userId, consumedAt: null }, orderBy: { createdAt: "desc" } })) as OtpToken | null;
}

export async function issueOtp(userId: string, phone: string, purpose: OtpPurpose) {
  const existing = await getLatest(userId, purpose);
  if (existing && existing.lastSentAt.getTime() > Date.now() - resendCooldownMs) {
    return { ok: false as const, reason: "COOLDOWN" as const, retryAfterMs: resendCooldownMs - (Date.now() - existing.lastSentAt.getTime()) };
  }

  const code = String(randomInt(100000, 1000000));
  const salt = randomUUID();
  const expiresAt = new Date(Date.now() + ttlMs);
  const template = notificationFor(purpose);

  const startedAt = new Date();
  await prisma.$transaction(async (tx) => {
    if (purpose === "RESET_PASSWORD") {
      await tx.passwordResetToken.updateMany({ where: { userId, consumedAt: null }, data: { consumedAt: new Date() } });
      await tx.passwordResetToken.create({ data: { userId, salt, tokenHash: hashOtp(code, salt), expiresAt, maxAttempts, lastSentAt: new Date() } });
    } else {
      await tx.verificationToken.updateMany({ where: { userId, consumedAt: null }, data: { consumedAt: new Date() } });
      await tx.verificationToken.create({ data: { userId, salt, tokenHash: hashOtp(code, salt), expiresAt, maxAttempts, lastSentAt: new Date() } });
    }

    await tx.notification.create({
      data: {
        userId,
        type: template.type,
        titleMg: template.titleMg,
        messageMg: template.messageMg,
      },
    });

    await tx.notificationOutbox.create({
      data: {
        userId,
        channel: "SMS",
        eventType: purpose,
        payload: {
          titleMg: template.titleMg,
          messageMg: `Ny kaody: ${code}`,
          target: phone,
          otp: true,
        } as never,
      },
    });
  });
  scheduleLatestNotifications(userId, startedAt);

  const exposeDevCode = !isProductionEnv() && env.OTP_DEV_EXPOSE === true;
  return { ok: true as const, code: exposeDevCode ? code : null, expiresAt, phone };
}

export async function consumeOtp(userId: string, code: string, purpose: OtpPurpose) {
  const token = await getLatest(userId, purpose);
  if (!token || token.expiresAt <= new Date()) return { ok: false as const, reason: "INVALID" as const };
  if (token.attemptCount >= token.maxAttempts) {
    await markConsumed(purpose, token.id);
    return { ok: false as const, reason: "MAX_ATTEMPTS" as const };
  }

  const valid = token.tokenHash === hashOtp(code, token.salt);
  if (!valid) {
    if (purpose === "RESET_PASSWORD") await prisma.passwordResetToken.update({ where: { id: token.id }, data: { attemptCount: { increment: 1 } } });
    else await prisma.verificationToken.update({ where: { id: token.id }, data: { attemptCount: { increment: 1 } } });
    return { ok: false as const, reason: "INVALID" as const };
  }

  await markConsumed(purpose, token.id);
  return { ok: true as const };
}

async function markConsumed(purpose: OtpPurpose, id: string) {
  if (purpose === "RESET_PASSWORD") await prisma.passwordResetToken.update({ where: { id }, data: { consumedAt: new Date() } });
  else await prisma.verificationToken.update({ where: { id }, data: { consumedAt: new Date() } });
}
