"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { normalizeMgPhone } from "@/lib/validation";
import { consumeOtp, issueOtp } from "@/lib/otp";
import { rateLimit } from "@/lib/rate-limit";

export type PasswordState = { error?: string; success?: string; devCode?: string | null };

export async function requestPasswordResetAction(_: PasswordState, formData: FormData): Promise<PasswordState> {
  const phone = normalizeMgPhone(String(formData.get("phone") || ""));
  const rate = rateLimit(`reset-request:${phone}`, 3, 10 * 60 * 1000);
  if (!rate.ok) return { error: "Maro loatra ny fangatahana. Andramo indray afaka fotoana fohy." };

  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user || user.status !== "ACTIVE") return { success: "Raha misy kaonty mifanaraka dia nalefa ny kaody." };

  try {
    const otp = await issueOtp(user.id, user.phone, "RESET_PASSWORD");
    return { success: "Raha misy kaonty mifanaraka dia nalefa ny kaody.", devCode: otp.code };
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

  const rate = rateLimit(`reset-confirm:${phone}`, 10, 10 * 60 * 1000);
  if (!rate.ok) return { error: "Maro loatra ny andrana. Andramo indray afaka fotoana fohy." };

  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user) return { error: "Tsy hita ny kaonty." };
  if (!(await consumeOtp(user.id, code, "RESET_PASSWORD"))) return { error: "Diso na lany daty ny kaody." };

  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next), mustChangePassword: false } }),
    prisma.notification.create({ data: { userId: user.id, type: "SYSTEM", titleMg: "Novana ny tenimiafina", messageMg: "Vita soa aman-tsara ny fanovana tenimiafina." } }),
  ]);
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
  const to = user.role === "SUPER_ADMIN" ? "/admin" : user.role === "MANAGER" ? "/mpitantana" : "/app";
  redirect(to);
}
