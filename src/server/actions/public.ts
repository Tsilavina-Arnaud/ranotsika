"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { mgPhoneRegex } from "@/lib/validation";

export type ContactFormState = { ok?: boolean; error?: string };

const contactSchema = z.object({
  fullName: z.string().trim().min(2, "Ilaina ny anarana"),
  phone: z.string().trim().regex(mgPhoneRegex, "Laharan-telefaona tsy manara-penitra"),
  subject: z.string().trim().min(3, "Ilaina ny lohahevitra"),
  message: z.string().trim().min(10, "Farafahakeliny tarehintsoratra 10"),
});

export async function submitContactAction(_: ContactFormState, formData: FormData): Promise<ContactFormState> {
  const parsed = contactSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Angona tsy mety." };

  const rate = rateLimit(`contact:${parsed.data.phone}`, 3, 10 * 60 * 1000);
  if (!rate.ok) return { error: "Maro loatra ny hafatra nalefa. Andramo indray afaka fotoana fohy." };

  await prisma.auditLog.create({
    data: {
      action: "CONTACT_MESSAGE",
      entityType: "ContactMessage",
      details: { ...parsed.data } as never,
    },
  });

  return { ok: true };
}
