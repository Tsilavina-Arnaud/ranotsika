import { createHash, randomInt, randomUUID } from "node:crypto";
import type { NotificationType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type OtpPurpose = "VERIFY_ACCOUNT" | "RESET_PASSWORD";

const ttlMs = 10 * 60 * 1000;

function hashOtp(code: string, salt: string) {
  return createHash("sha256").update(`${salt}:${code}`).digest("hex");
}

function notificationFor(purpose: OtpPurpose): { type: NotificationType; titleMg: string; messageMg: string } {
  if (purpose === "RESET_PASSWORD") {
    return { type: "SYSTEM", titleMg: "Kaody hamerenana tenimiafina", messageMg: "Nisy kaody fanamarinana nalefa. Manka any amin'ny pejy hamerenana tenimiafina." };
  }
  return { type: "REGISTRATION", titleMg: "Kaody fanamarinana kaonty", messageMg: "Nisy kaody fanamarinana nalefa hanamarina ny laharan-telefaonao." };
}

export async function issueOtp(userId: string, phone: string, purpose: OtpPurpose) {
  const code = String(randomInt(100000, 1000000));
  const salt = randomUUID();
  const expiresAt = new Date(Date.now() + ttlMs);

  await prisma.$transaction(async (tx) => {
    if (purpose === "RESET_PASSWORD") {
      await tx.passwordResetToken.updateMany({ where: { userId, consumedAt: null }, data: { consumedAt: new Date() } });
      await tx.passwordResetToken.create({ data: { userId, salt, tokenHash: hashOtp(code, salt), expiresAt } });
    } else {
      await tx.verificationToken.updateMany({ where: { userId, consumedAt: null }, data: { consumedAt: new Date() } });
      await tx.verificationToken.create({ data: { userId, salt, tokenHash: hashOtp(code, salt), expiresAt } });
    }
    const template = notificationFor(purpose);
    await tx.notification.create({ data: { userId, type: template.type, titleMg: template.titleMg, messageMg: template.messageMg } });
  });

  if (process.env.NODE_ENV !== "production") return { code, expiresAt };

  const webhook = process.env.SMS_WEBHOOK_URL;
  if (!webhook) throw new Error("Tsy misy fomba fanaterana kaody voapetraka.");
  const response = await fetch(webhook, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.SMS_WEBHOOK_TOKEN ?? ""}` },
    body: JSON.stringify({ phone, code, purpose }),
  });
  if (!response.ok) throw new Error("Tsy afaka nalefa ny kaody.");
  return { code: null, expiresAt };
}

export async function consumeOtp(userId: string, code: string, purpose: OtpPurpose) {
  if (purpose === "RESET_PASSWORD") {
    const token = await prisma.passwordResetToken.findFirst({ where: { userId, consumedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } });
    if (!token || token.tokenHash !== hashOtp(code, token.salt)) return false;
    await prisma.passwordResetToken.update({ where: { id: token.id }, data: { consumedAt: new Date() } });
    return true;
  }

  const token = await prisma.verificationToken.findFirst({ where: { userId, consumedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } });
  if (!token || token.tokenHash !== hashOtp(code, token.salt)) return false;
  await prisma.verificationToken.update({ where: { id: token.id }, data: { consumedAt: new Date() } });
  return true;
}
