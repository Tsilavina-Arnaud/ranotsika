export type PaymentInitInput = {
  amountAriary: number;
  phone: string;
  reference: string;
  description: string;
};

export type PaymentInitResult = {
  ok: boolean;
  providerReference?: string;
  message: string;
};

export interface PaymentProviderAdapter {
  code: "MVOLA" | "AIRTEL_MONEY" | "ORANGE_MONEY";
  initiate(input: PaymentInitInput): Promise<PaymentInitResult>;
  verifyWebhookSignature?(request: Request, rawBody: string): Promise<boolean>;
}
