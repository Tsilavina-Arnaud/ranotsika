import { describe, expect, it } from "vitest";
import { webhookSchema } from "@/lib/payments/types";

describe("payment webhook validation", () => {
  it("validates a well-formed event", () => {
    const parsed = webhookSchema.safeParse({
      eventId: "evt_0001", provider: "MVOLA", reference: "RTS-12345678",
      transactionId: "TX001", amountAriary: 5000, status: "SUCCESS", timestamp: Date.now(),
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects unknown providers and invalid amounts", () => {
    expect(webhookSchema.safeParse({ eventId: "evt_0001", provider: "FAKE", reference: "RTS-123456", transactionId: "TX001", amountAriary: 5000, status: "SUCCESS", timestamp: Date.now() }).success).toBe(false);
    expect(webhookSchema.safeParse({ eventId: "evt_0001", provider: "MVOLA", reference: "RTS-123456", transactionId: "TX001", amountAriary: -5, status: "SUCCESS", timestamp: Date.now() }).success).toBe(false);
  });
});
