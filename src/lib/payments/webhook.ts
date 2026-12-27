import { PaymentMethod, PaymentStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { verifySignature } from "@/lib/security";
import { paymentWebhookSecret } from "@/lib/env";
import { webhookSchema, type PaymentWebhookData } from "./types";
import { activateSubscriptionForPayment } from "./service";
import { auditLog } from "@/lib/audit";
import { enqueueNotification } from "@/lib/notifications/outbox";

export type ProcessResult =
  | { ok: true; duplicate: boolean; paymentId?: string; status?: string }
  | { ok: false; error: string; statusCode: number };

export async function processPaymentWebhook(rawBody: string, signature: string): Promise<ProcessResult> {
  if (!verifySignature(rawBody, signature, paymentWebhookSecret())) {
    return { ok: false, error: "Invalid signature", statusCode: 401 };
  }

  const parsedBody = JSON.parse(rawBody) as unknown;
  const parsed = webhookSchema.safeParse(parsedBody);
  if (!parsed.success) return { ok: false, error: "Invalid payload", statusCode: 400 };

  const data: PaymentWebhookData = parsed.data;
  if (Math.abs(Date.now() - data.timestamp) > 15 * 60 * 1000) {
    return { ok: false, error: "Replay detected", statusCode: 400 };
  }

  const duplicate = await prisma.paymentWebhookEvent.findUnique({
    where: { provider_eventId: { provider: data.provider as PaymentMethod, eventId: data.eventId } },
  });
  if (duplicate) {
    return { ok: true, duplicate: true, paymentId: duplicate.paymentId ?? undefined };
  }

  const payment = await prisma.payment.findUnique({ where: { reference: data.reference } });
  if (!payment) {
    await prisma.paymentWebhookEvent.create({
      data: { provider: data.provider as PaymentMethod, eventId: data.eventId, reference: data.reference, signature, payload: parsed.data as never, status: "UNKNOWN_PAYMENT" },
    });
    return { ok: false, error: "Unknown payment", statusCode: 404 };
  }

  if (payment.method !== data.provider) {
    return { ok: false, error: "Provider mismatch", statusCode: 400 };
  }
  if (payment.amountAriary !== data.amountAriary) {
    await prisma.paymentWebhookEvent.create({
      data: { paymentId: payment.id, provider: data.provider as PaymentMethod, eventId: data.eventId, reference: data.reference, signature, payload: parsed.data as never, status: "AMOUNT_MISMATCH" },
    });
    return { ok: false, error: "Amount mismatch", statusCode: 400 };
  }

  let event;
  try {
    event = await prisma.paymentWebhookEvent.create({
      data: { paymentId: payment.id, provider: data.provider as PaymentMethod, eventId: data.eventId, reference: data.reference, signature, payload: parsed.data as never, status: "PROCESSING" },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: true, duplicate: true, paymentId: payment.id };
    }
    throw error;
  }

  const result = await prisma.$transaction(async (tx) => {
    let alreadyProcessed = false;
    if (data.status === "SUCCESS") {
      const claimed = await tx.payment.updateMany({
        where: { id: payment.id, status: { notIn: [PaymentStatus.SUCCESS, PaymentStatus.CONFIRMED] } },
        data: { status: PaymentStatus.SUCCESS, providerReference: data.transactionId, providerPayload: parsed.data as never },
      });
      if (claimed.count === 0) alreadyProcessed = true;
      else await activateSubscriptionForPayment(tx, payment);
    } else {
      const claimed = await tx.payment.updateMany({
        where: { id: payment.id, status: { notIn: [PaymentStatus.SUCCESS, PaymentStatus.CONFIRMED] } },
        data: {
          status: data.status === "FAILED" ? PaymentStatus.FAILED : data.status === "EXPIRED" ? PaymentStatus.EXPIRED : PaymentStatus.PROCESSING,
          providerReference: data.transactionId,
          providerPayload: parsed.data as never,
        },
      });
      if (claimed.count === 0) alreadyProcessed = true;
      else if (data.status !== "PENDING") {
        await enqueueNotification(tx, {
          userId: payment.userId,
          type: "PAYMENT_FAILED",
          titleMg: "Fandoavana tsy nahomby",
          messageMg: `Tsy nahomby ny fandoavana ${payment.reference}.`,
          metadata: { paymentId: payment.id, status: data.status },
          channels: ["INTERNAL", "SMS"],
          eventType: "PAYMENT_FAILED",
        });
      }
    }
    return { alreadyProcessed };
  });

  await prisma.paymentWebhookEvent.update({ where: { id: event.id }, data: { status: result.alreadyProcessed ? "DUPLICATE_BUSINESS" : "PROCESSED", processedAt: new Date() } });
  await auditLog({ actorId: null, action: "PROCESS_PAYMENT_WEBHOOK", entityType: "Payment", entityId: payment.id, details: { eventId: data.eventId, status: data.status, amountAriary: data.amountAriary } });

  return { ok: true, duplicate: false, paymentId: payment.id, status: data.status };
}
