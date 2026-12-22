import { prisma } from "@/lib/prisma";

export type PaymentNumbers = {
  MVOLA?: string | null;
  AIRTEL_MONEY?: string | null;
  ORANGE_MONEY?: string | null;
};

const DEFAULT_NUMBERS: PaymentNumbers = {
  MVOLA: "038 80 979 59",
  AIRTEL_MONEY: "033 75 300 82",
  ORANGE_MONEY: null,
};

export async function getPaymentNumbers(): Promise<PaymentNumbers> {
  try {
    const setting = await prisma.platformSetting.findUnique({ where: { key: "manual_payment_numbers" } });
    if (!setting) return DEFAULT_NUMBERS;
    const value = setting.value as PaymentNumbers;
    return {
      MVOLA: value.MVOLA ?? DEFAULT_NUMBERS.MVOLA,
      AIRTEL_MONEY: value.AIRTEL_MONEY ?? DEFAULT_NUMBERS.AIRTEL_MONEY,
      ORANGE_MONEY: value.ORANGE_MONEY ?? null,
    };
  } catch {
    return DEFAULT_NUMBERS;
  }
}

export async function getPlatformText(key: string, fallback = "") {
  try {
    const setting = await prisma.platformSetting.findUnique({ where: { key } });
    if (!setting || typeof setting.value !== "object" || setting.value === null) return fallback;
    const value = setting.value as Record<string, unknown>;
    return typeof value.text === "string" ? value.text : fallback;
  } catch {
    return fallback;
  }
}
