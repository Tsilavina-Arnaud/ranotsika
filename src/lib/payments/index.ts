import { PaymentMethod } from "@prisma/client";
import { env, assertMockAllowed } from "@/lib/env";
import { mockPaymentProvider } from "./mock";
import type { PaymentProviderAdapter } from "./types";

assertMockAllowed(env.PAYMENT_MODE, "PAYMENT_MODE");

const inactive = (code: PaymentMethod): PaymentProviderAdapter => ({
  code,
  async initiate() {
    return { ok: false, message: `${code} n’a pas encore d’intégration officielle.` };
  },
});

export const paymentProviders: Record<PaymentMethod, PaymentProviderAdapter> = {
  MVOLA: env.PAYMENT_MODE === "mock" ? mockPaymentProvider : inactive("MVOLA"),
  AIRTEL_MONEY: env.PAYMENT_MODE === "mock" ? mockPaymentProvider : inactive("AIRTEL_MONEY"),
  ORANGE_MONEY: env.PAYMENT_MODE === "mock" ? mockPaymentProvider : inactive("ORANGE_MONEY"),
  MANUAL_TRANSFER: inactive("MANUAL_TRANSFER"),
  MANUAL_ADMIN: inactive("MANUAL_ADMIN"),
};

export function getProvider(method: PaymentMethod) {
  return paymentProviders[method];
}

export { mockPaymentProvider };
export type * from "./types";
