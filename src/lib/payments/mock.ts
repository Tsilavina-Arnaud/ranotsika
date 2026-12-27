import type { PaymentInitInput, PaymentInitResult, PaymentWebhookData, PaymentProviderAdapter, WebhookOutcome } from "./types";
import { paymentWebhookSecret } from "@/lib/env";
import { signPayload } from "@/lib/security";

export class MockPaymentProvider implements PaymentProviderAdapter {
  code = "MVOLA" as const;

  async initiate(input: PaymentInitInput): Promise<PaymentInitResult> {
    return {
      ok: true,
      providerReference: `MOCK-${input.reference}`,
      message: "Simulation de paiement créée.",
      details: input,
    };
  }

  buildWebhook(data: Omit<PaymentWebhookData, "eventId" | "timestamp"> & { eventId?: string; timestamp?: number }) {
    const payload: PaymentWebhookData = {
      ...data,
      eventId: data.eventId ?? `evt_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
      timestamp: data.timestamp ?? Date.now(),
    };
    const raw = JSON.stringify(payload);
    const signature = signPayload(raw, paymentWebhookSecret());
    return { payload, raw, signature };
  }
}

export function outcomeToStatus(outcome: WebhookOutcome): "SUCCESS" | "FAILED" | "EXPIRED" | "PENDING" {
  return outcome;
}

export const mockPaymentProvider = new MockPaymentProvider();
