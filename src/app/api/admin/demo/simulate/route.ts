import { NextRequest, NextResponse } from "next/server";
import { PaymentMethod } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { assertSimulationAllowed } from "@/lib/env";
import { mockPaymentProvider } from "@/lib/payments/mock";
import { processPaymentWebhook } from "@/lib/payments/webhook";
import { auditLog } from "@/lib/audit";

const methods = ["MVOLA", "AIRTEL_MONEY", "ORANGE_MONEY"] as const;
const outcomes = ["SUCCESS", "FAILED", "PENDING", "EXPIRED"] as const;

export async function POST(request: NextRequest) {
  try {
    assertSimulationAllowed();
  } catch {
    return NextResponse.json({ error: "Simulation disabled" }, { status: 404 });
  }

  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Tsy nahazo alalana." }, { status: 403 });

  const body = await request.json().catch(() => null) as { paymentId?: string; outcome?: string; duplicate?: boolean; invalidSignature?: boolean } | null;
  if (!body?.paymentId || !body.outcome || !outcomes.includes(body.outcome as never)) {
    return NextResponse.json({ error: "Invalid simulation request" }, { status: 400 });
  }

  const payment = await prisma.payment.findUnique({ where: { id: body.paymentId } });
  if (!payment || !methods.includes(payment.method as never)) return NextResponse.json({ error: "Payment not found" }, { status: 404 });

  const signed = mockPaymentProvider.buildWebhook({
    provider: payment.method as PaymentMethod,
    reference: payment.reference,
    transactionId: `TX-${Date.now()}`,
    amountAriary: payment.amountAriary,
    status: body.outcome as never,
    phone: payment.senderPhone ?? undefined,
    eventId: body.duplicate ? `fixed_${payment.id}_${body.outcome}` : undefined,
  });

  const signature = body.invalidSignature ? "bad-signature" : signed.signature;
  const result = await processPaymentWebhook(signed.raw, signature);

  await auditLog({
    actorId: session.id,
    action: "DEMO_SIMULATE_PAYMENT",
    entityType: "Payment",
    entityId: payment.id,
    details: { outcome: body.outcome, duplicate: body.duplicate ?? false, invalidSignature: body.invalidSignature ?? false, result },
  });

  return NextResponse.json({ ...result, payload: signed.payload, signature });
}
