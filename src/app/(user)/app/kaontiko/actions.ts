"use server";

import { revalidatePath } from "next/cache";
import { Prisma, PaymentMethod, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { normalizeMgPhone } from "@/lib/validation";
import { generatePaymentReference } from "@/lib/payments/service";
import { auditLog } from "@/lib/audit";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { APP_TIMEZONE } from "@/lib/format";
import { dispatchLatestNotifications } from "@/lib/realtime/notifications";

export type PaymentState = { error?: string; success?: string };

const methods: PaymentMethod[] = ["MVOLA", "AIRTEL_MONEY", "ORANGE_MONEY"];

function normalizeReference(value: string) {
  return value.replace(/\s+/g, "").toUpperCase();
}

function transferDateValue(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = fromZonedTime(`${value}T00:00:00`, APP_TIMEZONE);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function submitManualPaymentAction(_: PaymentState, formData: FormData): Promise<PaymentState> {
  const session = await getSession();
  if (!session || session.role !== "USER") return { error: "Tsy nahazo alalana." };

  const planCode = String(formData.get("planCode") || "");
  const method = String(formData.get("method") || "") as PaymentMethod;
  const waterPointId = String(formData.get("waterPointId") || "");
  const cashPointName = String(formData.get("cashPointName") || "").trim();
  const externalReference = String(formData.get("externalReference") || "").trim();
  const transferDateRaw = String(formData.get("transferDate") || "");
  const senderPhone = normalizeMgPhone(String(formData.get("senderPhone") || ""));

  if (!["PLUS", "UNLIMITED"].includes(planCode)) return { error: "Drafitra tsy mety." };
  if (!methods.includes(method)) return { error: "Fomba fandoavana tsy mety." };
  if (!waterPointId) return { error: "Ilaina ny toerana fakana rano." };
  if (cashPointName.length < 2) return { error: "Ampidiro ny anaran'ny mpandefa eo an-toerana." };
  if (externalReference.length < 4) return { error: "Ampidiro ny laharan'ny famindrana." };
  if (senderPhone && !/^(03\d{8}|\+2613\d{8})$/.test(senderPhone)) return { error: "Laharan-telefaona tsy mety." };

  const transferDate = transferDateValue(transferDateRaw);
  if (!transferDate) return { error: "Tsy mety ny daty nandefasana." };
  const today = fromZonedTime(formatInTimeZone(new Date(), APP_TIMEZONE, "yyyy-MM-dd") + "T00:00:00", APP_TIMEZONE);
  if (transferDate > today) return { error: "Tsy azo tsara ny daty ho any ambony." };
  if (transferDate < new Date(today.getTime() - 30 * 86_400_000)) return { error: "Tsy azo tsara ny daty lasa > 30 andro." };

  const plan = await prisma.subscriptionPlan.findUnique({ where: { code: planCode as never } });
  if (!plan || !plan.isActive) return { error: "Drafitra tsy misy." };

  const waterPoint = await prisma.waterPoint.findUnique({ where: { id: waterPointId } });
  if (!waterPoint || waterPoint.status !== "ACTIVE") return { error: "Tsy misy na tsy misokatra ity toerana rano ity." };

  const normalizedReference = normalizeReference(externalReference);

  try {
    const startedAt = new Date();
    let recipients: string[] = [];
    const payment = await prisma.$transaction(async (tx) => {
      const duplicate = await tx.payment.findFirst({
        where: { method, externalReferenceNormalized: normalizedReference },
        select: { id: true, status: true },
      });
      if (duplicate) {
        const error = new Error("DUPLICATE_REFERENCE");
        error.message = `DUPLICATE_REFERENCE:${duplicate.status}`;
        throw error;
      }

      const created = await tx.payment.create({
        data: {
          userId: session.id,
          planId: plan.id,
          method,
          amountAriary: plan.priceAriary,
          status: PaymentStatus.PENDING_REVIEW,
          reference: generatePaymentReference(),
          externalReference,
          externalReferenceNormalized: normalizedReference,
          cashPointName,
          transferDate,
          waterPointId,
          senderPhone: senderPhone || null,
        },
      });

      const managers = await tx.waterPointManager.findMany({
        where: { waterPointId },
        include: { user: { select: { id: true, fullName: true, phone: true } } },
      });
      recipients = managers.length > 0 ? managers.map((manager) => manager.userId) : await tx.user.findMany({ where: { role: "SUPER_ADMIN" }, select: { id: true } }).then((admins) => admins.map((admin) => admin.id));

      for (const userId of recipients) {
        await tx.notification.create({
          data: {
            userId,
            type: "PAYMENT_PENDING",
            titleMg: "Fandoavana vaovao ho anarana",
            messageMg: `Fandoavana ${formatAmount(plan.priceAriary)} ho an'ny ${waterPoint.name}. Laharana: ${externalReference}.`,
            metadata: { paymentId: created.id, waterPointId },
          },
        });
      }

      await tx.notification.create({
        data: {
          userId: session.id,
          type: "PAYMENT_PENDING",
          titleMg: "Voaray ny fandoavanao",
          messageMg: `Hamarinoa ny fandoavana ${plan.nameMg}. Tsy voaforona ny famandrihana tao an-toerana izao.`,
          metadata: { paymentId: created.id },
        },
      });

      await auditLog({
        actorId: session.id,
        action: "SUBMIT_MANUAL_PAYMENT",
        entityType: "Payment",
        entityId: created.id,
        details: { method, waterPointId, cashPointName, amountAriary: plan.priceAriary } as never,
        tx,
      });

      return created;
    });

    await Promise.all([...new Set([session.id, ...recipients])].map((userId) => dispatchLatestNotifications(userId, startedAt)));

    revalidatePath("/app/kaontiko");
    revalidatePath("/app/fampandrenesana");
    return { success: `Voaray ny fangatahanao (laharana ${payment.reference}). Hamarinin'ny mpitantana ambony ny fandoavana.` };
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("DUPLICATE_REFERENCE")) {
      return { error: "Efa misy fandoavana ara-iny ity laharana ity. Jereo ny laharana na rata azo." };
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "Efa misy fandoavana ara-iny ity laharana ity. Jereo ny laharana na rata azo." };
    }
    return { error: "Tsy afaka nampitahana ny fandoavana. Andramo indray." };
  }
}

function formatAmount(value: number) {
  return `${value.toLocaleString("fr-MG")} Ar`;
}