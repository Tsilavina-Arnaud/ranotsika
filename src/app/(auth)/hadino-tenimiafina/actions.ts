"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getSession, getSessionCookieName, revokeAllUserSessions } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { normalizeMgPhone } from "@/lib/validation";
import { consumeOtp, issueOtp } from "@/lib/otp";
import { enforceRateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { dispatchLatestNotifications } from "@/lib/realtime/notifications";

export type PasswordState = { error?: string; success?: string; devCode?: string | null };

export async function requestPasswordResetAction(_: PasswordState, formData: FormData): Promise<PasswordState> {
  const phone = normalizeMgPhone(String(formData.get("phone") || ""));
  const rate = await enforceRateLimit(`reset-request:${phone}`, RATE_LIMITS.otpRequest);
  if (!rate.ok) return { error: "Maro loatra ny fangatahana. Andramo indray afaka fotoana fohy." };

  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user || user.status !== "ACTIVE") return { success: "Raha misy kaonty mifanaraka dia nalefa ny kaody." };

  try {
    const otp = await issueOtp(user.id, user.phone, "RESET_PASSWORD");
    if (!otp.ok) return { success: "Raha misy kaonty mifanaraka dia nalefa ny kaody.", devCode: null };
    return { success: "Raha misy kaonty mifanaraka dia nalefa ny kaody.", devCode: otp.code ?? null };
  } catch {
    return { error: "Tsy afaka nalefa ny kaody. Mifandraisa amin'ny sehatra." };
  }
}

export async function resetPasswordAction(_: PasswordState, formData: FormData): Promise<PasswordState> {
  const phone = normalizeMgPhone(String(formData.get("phone") || ""));
  const code = String(formData.get("code") || "").trim();
  const next = String(formData.get("newPassword") || "");
  const confirm = String(formData.get("confirmPassword") || "");
  if (!/^\d{6}$/.test(code)) return { error: "Kaody 6 isa no ilaina." };
  if (next.length < 8) return { error: "Farafahakeliny tarehintsoratra 8 ny tenimiafina." };
  if (next !== confirm) return { error: "Tsy mitovy ny tenimiafina." };

  const rate = await enforceRateLimit(`reset-confirm:${phone}`, RATE_LIMITS.otpVerify);
  if (!rate.ok) return { error: "Maro loatra ny andrana. Andramo indray afaka fotoana fohy." };

  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user || user.status !== "ACTIVE") return { error: "Diso na lany daty ny kaody." };
  const consumed = await consumeOtp(user.id, code, "RESET_PASSWORD");
  if (!consumed.ok) return { error: consumed.reason === "MAX_ATTEMPTS" ? "Efa be loatra ny andrana. Manga kaody vaovao." : "Diso na lany daty ny kaody." };

  const startedAt = new Date();
  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next), mustChangePassword: false } }),
    prisma.session.deleteMany({ where: { userId: user.id } }),
    prisma.passwordResetToken.updateMany({ where: { userId: user.id, consumedAt: null }, data: { consumedAt: new Date() } }),
    prisma.notification.create({ data: { userId: user.id, type: "PASSWORD_RESET", titleMg: "Novana ny tenimiafina", messageMg: "Vita soa aman-tsara ny fanovana tenimiafina." } }),
    prisma.auditLog.create({ data: { actorId: user.id, action: "RESET_PASSWORD", entityType: "User", entityId: user.id } }),
  ]);
  await dispatchLatestNotifications(user.id, startedAt);
  await revokeAllUserSessions(user.id);
  redirect("/miditra?reset=1");
}

export async function changePasswordAction(_: PasswordState, formData: FormData): Promise<PasswordState> {
  const session = await getSession();
  if (!session) redirect("/miditra");
  const current = String(formData.get("currentPassword") || "");
  const next = String(formData.get("newPassword") || "");
  const confirm = String(formData.get("confirmPassword") || "");
  if (next.length < 8) return { error: "Farafahakeliny tarehintsoratra 8." };
  if (next !== confirm) return { error: "Tsy mitovy ny tenimiafina vaovao." };

  const user = await prisma.user.findUnique({ where: { id: session.id } });
  if (!user) redirect("/miditra");
  if (!(await verifyPassword(current, user.passwordHash))) return { error: "Diso ny tenimiafina ankehitriny." };

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(next), mustChangePassword: false },
  });
  const token = (await cookies()).get(getSessionCookieName())?.value;
  if (token) {
    await revokeAllUserSessions(user.id, token);
  } else {
    await prisma.session.deleteMany({ where: { userId: user.id } });
  }
  const to = user.role === "SUPER_ADMIN" ? "/admin" : user.role === "MANAGER" ? "/mpitantana" : "/app";
  redirect(to);
}
