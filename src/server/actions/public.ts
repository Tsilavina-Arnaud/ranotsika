"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import { normalizedPhone } from "@/lib/validation";
import { dispatchNotification } from "@/lib/realtime/notifications";

export type ContactFormState = { ok?: boolean; error?: string };

const contactSchema = z.object({
  fullName: z.string().trim().min(2, "Ilaina ny anarana"),
  phone: normalizedPhone,
  subject: z.string().trim().min(3, "Ilaina ny lohahevitra"),
  message: z.string().trim().min(10, "Farafahakeliny tarehintsoratra 10"),
});

export async function submitContactAction(_: ContactFormState, formData: FormData): Promise<ContactFormState> {
  const parsed = contactSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Angona tsy mety." };

  const rate = await rateLimit(`contact:${parsed.data.phone}`, 3, 10 * 60 * 1000);
  if (!rate.ok) return { error: "Maro loatra ny hafatra nalefa. Andramo indray afaka fotoana fohy." };

  const startedAt = new Date();
  const contact = await prisma.contactMessage.create({
    data: {
      fullName: parsed.data.fullName,
      phone: parsed.data.phone,
      subject: parsed.data.subject,
      message: parsed.data.message,
    },
  });
  const admins = await prisma.user.findMany({
    where: { role: "SUPER_ADMIN", status: "ACTIVE", deletedAt: null },
    select: { id: true },
  });
  if (admins.length > 0) {
    await prisma.notification.createMany({
      data: admins.map((admin) => ({
        userId: admin.id,
        type: "SYSTEM",
        titleMg: "Hafatra vaovao avy amin’ny fifandraisana",
        messageMg: `${contact.fullName}: ${contact.subject}`,
        metadata: { contactMessageId: contact.id },
      })),
    });
    for (const admin of admins) await dispatchNotification(
      await prisma.notification.findFirstOrThrow({
        where: { userId: admin.id, metadata: { path: ["contactMessageId"], equals: contact.id }, createdAt: { gte: startedAt } },
      }),
    );
  }

  await prisma.auditLog.create({
    data: {
      action: "CONTACT_MESSAGE",
      entityType: "ContactMessage",
      details: { fullName: parsed.data.fullName, phone: parsed.data.phone, subject: parsed.data.subject } as never,
    },
  });

  return { ok: true };
}
