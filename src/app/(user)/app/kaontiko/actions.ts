"use server";

import { revalidatePath } from "next/cache";
import { PaymentMethod } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { normalizeMgPhone } from "@/lib/validation";

export type PaymentState = { error?: string; success?: string };

const methods: PaymentMethod[] = ["MVOLA", "AIRTEL_MONEY", "ORANGE_MONEY"];

export async function submitManualPaymentAction(_: PaymentState, formData: FormData): Promise<PaymentState> {
  const session = await getSession();
  if (!session || session.role !== "USER") return { error: "Tsy nahazo alalana." };

  const planCode = String(formData.get("planCode") || "");
  const method = String(formData.get("method") || "") as PaymentMethod;
  const senderPhone = normalizeMgPhone(String(formData.get("senderPhone") || ""));
  const externalReference = String(formData.get("externalReference") || "").trim();

  if (!["PLUS", "UNLIMITED"].includes(planCode)) return { error: "Drafitra tsy mety." };
  if (!methods.includes(method)) return { error: "Fomba fandoavana tsy mety." };
  if (externalReference.length < 4) return { error: "Ampidiro ny laharan'ny famindrana." };

  const plan = await prisma.subscriptionPlan.findUnique({ where: { code: planCode as never } });
  if (!plan || !plan.isActive) return { error: "Drafitra tsy misy." };

  await prisma.payment.create({
    data: {
      userId: session.id,
      planId: plan.id,
      amountAriary: plan.priceAriary,
      method,
      status: "PENDING",
      externalReference,
      senderPhone: senderPhone || null,
    },
  });

  await prisma.notification.create({
    data: {
      userId: session.id,
      type: "SYSTEM",
      titleMg: "Voaray ny fandoavanao",
      messageMg: `Hamarinao ny fandoavana ${plan.nameMg}. Hampahafantarina ianao rehefa voamarina.`,
    },
  });

  revalidatePath("/app/kaontiko");
  revalidatePath("/app/fampandrenesana");
  return { success: "Voaray ny fangatahanao. Hamarinin&apos;ny ekipa RANOTSIKA ny fandoavana." };
}
