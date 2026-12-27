import type { PaymentMethod } from "@prisma/client";
import { z } from "zod";

export type PaymentInitInput = {
  reference: string;
  amountAriary: number;
  phone: string;
  description: string;
};

export type PaymentInitResult = {
  ok: boolean;
  providerReference?: string;
  message: string;
  details?: unknown;
};

export type WebhookOutcome = "SUCCESS" | "FAILED" | "PENDING" | "EXPIRED";

export type PaymentWebhookData = {
  eventId: string;
  provider: PaymentMethod;
  reference: string;
  transactionId: string;
  amountAriary: number;
  status: WebhookOutcome;
  timestamp: number;
  phone?: string;
};

export interface PaymentProviderAdapter {
  code: PaymentMethod;
  initiate(input: PaymentInitInput): Promise<PaymentInitResult>;
  verifyWebhookSignature?(payload: string, signature: string): Promise<boolean>;
}

export const webhookSchema = z.object({
  eventId: z.string().min(8),
  provider: z.enum(["MVOLA", "AIRTEL_MONEY", "ORANGE_MONEY"]),
  reference: z.string().min(8),
  transactionId: z.string().min(4),
  amountAriary: z.number().int().positive(),
  status: z.enum(["SUCCESS", "FAILED", "PENDING", "EXPIRED"]),
  timestamp: z.number().int(),
  phone: z.string().optional(),
});
