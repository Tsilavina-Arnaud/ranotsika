import { NextRequest, NextResponse } from "next/server";
import { PaymentMethod } from "@prisma/client";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizeMgPhone } from "@/lib/validation";
import { enforceRateLimit, RATE_LIMITS } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/security";
import { initiatePayment } from "@/lib/payments/service";

const schema = z.object({
  planCode: z.enum(["PLUS", "UNLIMITED"]),
  method: z.enum(["MVOLA", "AIRTEL_MONEY", "ORANGE_MONEY"]),
  senderPhone: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "USER") return NextResponse.json({ error: "Tsy nahazo alalana." }, { status: 401 });

  const rate = await enforceRateLimit(`payment:${session.id}:${getClientIp(request)}`, RATE_LIMITS.payment);
  if (!rate.ok) return NextResponse.json({ error: "Maro loatra ny fangatahana." }, { status: 429 });

  const body = schema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Angona tsy mety." }, { status: 400 });

  const plan = await prisma.subscriptionPlan.findUnique({ where: { code: body.data.planCode } });
  if (!plan || !plan.isActive || plan.priceAriary <= 0) return NextResponse.json({ error: "Drafitra tsy misy." }, { status: 400 });

  const result = await initiatePayment({
    userId: session.id,
    planId: plan.id,
    method: body.data.method as PaymentMethod,
    senderPhone: body.data.senderPhone ? normalizeMgPhone(body.data.senderPhone) : null,
    amountAriary: plan.priceAriary,
    description: plan.nameMg,
  });

  return NextResponse.json({
    paymentId: result.payment.id,
    reference: result.reference,
    providerReference: result.providerResult.providerReference ?? null,
    status: result.payment.status,
    message: result.providerResult.message,
  });
}
