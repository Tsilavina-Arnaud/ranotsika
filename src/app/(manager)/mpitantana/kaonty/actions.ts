"use server";

import { revalidatePath } from "next/cache";
import { PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { dispatchLatestNotifications } from "@/lib/realtime/notifications";

export type ManagerPaymentState = { error?: string; success?: string };

export async function reviewManagerPaymentAction(_: ManagerPaymentState, formData: FormData): Promise<ManagerPaymentState> {
  const session = await getSession();
  if (!session || session.role !== "MANAGER") return { error: "Tsy nahazo alalana." };

  const paymentId = String(formData.get("paymentId") || "");
  const decision = String(formData.get("decision") || "");
  const reviewNote = String(formData.get("reviewNote") || "").trim();
  if (!["CONFIRMED", "REJECTED"].includes(decision)) return { error: "Fanapahan-kevitra tsy mety." };
  if (reviewNote.length < 5) return { error: "Ilaina ny sesona/fanamafisana ary voasoratra." };

  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { plan: true, user: true, waterPoint: true },
  });
  if (!payment?.waterPointId) return { error: "Tsy hita ny fandoavana." };

  const link = await prisma.waterPointManager.findFirst({
    where: { userId: session.id, waterPointId: payment.waterPointId, waterPoint: { deletedAt: null } },
  });
  if (!link) return { error: "Tsy ianao no tompon'andraikitra amin'ity toerana ity." };
  if (payment.userId === session.id) return { error: "Tsy azo voamarina ny fandoavana amikoana ianao." };

  const reviewable: PaymentStatus[] = [PaymentStatus.PENDING, PaymentStatus.VERIFYING, PaymentStatus.PENDING_REVIEW];
  if (!reviewable.includes(payment.status)) return { error: "Efa voamarina ity fandoavana ity." };

  const startedAt = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: paymentId },
      data: {
        status: decision === "CONFIRMED" ? PaymentStatus.SUCCESS : PaymentStatus.FAILED,
        reviewedById: session.id,
        reviewedAt: new Date(),
        reviewNote,
      },
    });

    if (decision === "CONFIRMED") {
      const startsAt = new Date();
      const endsAt = payment.plan.durationDays == null ? null : new Date(startsAt.getTime() + payment.plan.durationDays * 86_400_000);
      const subscription = await tx.subscription.create({
        data: {
          userId: payment.userId,
          planId: payment.planId,
          status: "ACTIVE",
          startsAt,
          endsAt,
          remainingReservations: payment.plan.monthlyQuota ?? null,
          notes: `Fandoavana ${payment.externalReference || payment.id}`,
        },
      });
      await tx.payment.update({ where: { id: paymentId }, data: { subscriptionId: subscription.id } });
      await tx.notification.create({
        data: {
          userId: payment.userId,
          type: "PAYMENT_CONFIRMED",
          titleMg: "Voamarina ny fandoavana",
          messageMg: `Miasa ny ${payment.plan.nameMg}. Nohavaozina ny famandrihanao.`,
          metadata: { paymentId, subscriptionId: subscription.id },
        },
      });
    } else {
      await tx.notification.create({
        data: {
          userId: payment.userId,
          type: "PAYMENT_REJECTED",
          titleMg: "Nolavina ny fandoavana",
          messageMg: `Tsy voamarina ny fandoavana. Sesona: ${reviewNote}`,
          metadata: { paymentId },
        },
      });
    }

    await auditLog({
      actorId: session.id,
      action: "REVIEW_PAYMENT",
      entityType: "Payment",
      entityId: paymentId,
      details: { decision, amountAriary: payment.amountAriary, reviewNote, waterPointId: payment.waterPointId, managerScope: true } as never,
      tx,
    });
  });

  await dispatchLatestNotifications(payment.userId, startedAt);

  revalidatePath("/mpitantana/kaonty/fandoavana");
  revalidatePath("/admin/fandoavana");
  revalidatePath("/app/kaontiko");
  return { success: decision === "CONFIRMED" ? "Fandoavana voamarina." : "Fandoavana nolavina." };
}