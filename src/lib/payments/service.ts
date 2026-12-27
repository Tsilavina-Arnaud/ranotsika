import { PaymentMethod, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit";
import { enqueueNotification } from "@/lib/notifications/outbox";
import { getProvider } from "./index";
import type { PaymentInitInput } from "./types";

export function generatePaymentReference() {
  const now = new Date();
  const stamp = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, "0")}${String(now.getUTCDate()).padStart(2, "0")}`;
  return `RTS-${stamp}-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
}

export async function initiatePayment(input: {
  userId: string;
  planId: string;
  method: PaymentMethod;
  senderPhone?: string | null;
  amountAriary: number;
  description: string;
}) {
  const reference = generatePaymentReference();
  const payment = await prisma.payment.create({
    data: {
      userId: input.userId,
      planId: input.planId,
      method: input.method,
      amountAriary: input.amountAriary,
      status: PaymentStatus.PENDING,
      reference,
      senderPhone: input.senderPhone ?? null,
    },
  });

  const initInput: PaymentInitInput = {
    reference,
    amountAriary: input.amountAriary,
    phone: input.senderPhone ?? "",
    description: input.description,
  };

  const provider = getProvider(input.method);
  let providerResult;
  try {
    providerResult = await provider.initiate(initInput);
  } catch (error) {
    providerResult = { ok: false, message: error instanceof Error ? error.message : "provider error" };
  }

  await prisma.paymentAttempt.create({
    data: {
      paymentId: payment.id,
      provider: input.method,
      status: providerResult.ok ? PaymentStatus.PROCESSING : PaymentStatus.FAILED,
      providerReference: providerResult.providerReference ?? null,
      requestPayload: initInput as never,
      responsePayload: providerResult as never,
    },
  });

  if (!providerResult.ok) {
    await prisma.payment.update({ where: { id: payment.id }, data: { status: PaymentStatus.FAILED } });
  }

  await auditLog({
    actorId: input.userId,
    action: "INITIATE_PAYMENT",
    entityType: "Payment",
    entityId: payment.id,
    details: { reference, method: input.method, amountAriary: input.amountAriary },
  });

  return { payment, providerResult, reference };
}

export async function activateSubscriptionForPayment(tx: Parameters<typeof enqueueNotification>[0], payment: { id: string; userId: string; planId: string; reference: string }, actorId?: string | null) {
  const plan = await tx.subscriptionPlan.findUnique({ where: { id: payment.planId } });
  if (!plan) throw new Error("PLAN_NOT_FOUND");

  const startsAt = new Date();
  const endsAt = plan.durationDays == null ? null : new Date(startsAt.getTime() + plan.durationDays * 86_400_000);

  const activeSubs = await tx.subscription.findMany({
    where: { userId: payment.userId, status: "ACTIVE" },
    select: { id: true, remainingReservations: true },
  });
  const carriedRemaining = activeSubs.reduce((sum, sub) => sum + (sub.remainingReservations ?? 0), 0);

  await tx.subscription.updateMany({ where: { userId: payment.userId, status: "ACTIVE" }, data: { status: "CANCELED" } });
  const subscription = await tx.subscription.create({
    data: {
      userId: payment.userId,
      planId: plan.id,
      status: "ACTIVE",
      startsAt,
      endsAt,
      remainingReservations: plan.monthlyQuota == null ? null : plan.monthlyQuota + (carriedRemaining > 0 ? carriedRemaining : 0),
      notes: `Paiement ${payment.reference}${carriedRemaining > 0 ? ` (+${carriedRemaining} restantes conservées)` : ""}`,
    },
  });
  await tx.payment.update({ where: { id: payment.id }, data: { subscriptionId: subscription.id } });
  await enqueueNotification(tx, {
    userId: payment.userId,
    type: "PAYMENT_CONFIRMED",
    titleMg: "Voamarina ny fandoavana",
    messageMg: `Miasa ny ${plan.nameMg}.`,
    metadata: { paymentId: payment.id, subscriptionId: subscription.id },
    channels: ["INTERNAL", "SMS"],
    eventType: "PAYMENT_SUCCESS",
  });
  await auditLog({ actorId: actorId ?? null, action: "ACTIVATE_SUBSCRIPTION", entityType: "Payment", entityId: payment.id, tx });
  return subscription;
}
