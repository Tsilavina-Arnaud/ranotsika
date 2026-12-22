"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { normalizeMgPhone } from "@/lib/validation";
import { consumeOtp, issueOtp } from "@/lib/otp";
import { rateLimit } from "@/lib/rate-limit";

export type OtpState = { error?: string; success?: string; devCode?: string | null };

export async function verifyAccountAction(_: OtpState, formData: FormData): Promise<OtpState> {
  const phone = normalizeMgPhone(String(formData.get("phone") || ""));
  const code = String(formData.get("code") || "").trim();
  if (!/^\d{6}$/.test(code)) return { error: "Kaody 6 isa no ilaina." };

  const rate = rateLimit(`verify:${phone}`, 10, 10 * 60 * 1000);
  if (!rate.ok) return { error: "Maro loatra ny andrana. Andramo indray afaka fotoana fohy." };

  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user) return { error: "Tsy hita ny kaonty." };
  if (user.isPhoneVerified) redirect("/miditra?voamarina=1");
  if (!(await consumeOtp(user.id, code, "VERIFY_ACCOUNT"))) return { error: "Diso na lany daty ny kaody." };

  await prisma.user.update({ where: { id: user.id }, data: { isPhoneVerified: true } });
  await prisma.notification.create({
    data: { userId: user.id, type: "REGISTRATION", titleMg: "Voamarina ny kaontinao", messageMg: "Afaka miditra sy mamandrika laharana ianao izao." },
  });
  redirect("/miditra?voamarina=1");
}

export async function resendVerificationAction(_: OtpState, formData: FormData): Promise<OtpState> {
  const phone = normalizeMgPhone(String(formData.get("phone") || ""));
  const rate = rateLimit(`resend:${phone}`, 3, 10 * 60 * 1000);
  if (!rate.ok) return { error: "Maro loatra ny kaody nalefa. Andramo indray afaka fotoana fohy." };

  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user) return { error: "Tsy hita ny kaonty." };
  try {
    const otp = await issueOtp(user.id, user.phone, "VERIFY_ACCOUNT");
    return { success: "Kaody vaovao nalefa.", devCode: otp.code };
  } catch {
    return { error: "Tsy afaka nalefa ny kaody. Mifandraisa amin'ny sehatra." };
  }
}
