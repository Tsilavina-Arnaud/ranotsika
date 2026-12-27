import { describe, expect, it } from "vitest";
import { signPayload, verifySignature } from "@/lib/security";

describe("webhook signatures", () => {
  it("accepts valid signatures and rejects tampering", () => {
    const raw = JSON.stringify({ eventId: "evt_123", amount: 100 });
    const signature = signPayload(raw, "secret");
    expect(verifySignature(raw, signature, "secret")).toBe(true);
    expect(verifySignature(raw + "x", signature, "secret")).toBe(false);
    expect(verifySignature(raw, "bad", "secret")).toBe(false);
  });
});
