import { describe, expect, it } from "vitest";
import { mgPhoneRegex, normalizeMgPhone, reservationSchema } from "@/lib/validation";

describe("validation", () => {
  it("normalizes Madagascar phone numbers", () => {
    expect(normalizeMgPhone("+261331234567")).toBe("0331234567");
    expect(normalizeMgPhone(" 0321234567 ")).toBe("0321234567");
  });

  it("validates Madagascar phone formats", () => {
    expect(mgPhoneRegex.test("0321234567")).toBe(true);
    expect(mgPhoneRegex.test("033123456")).toBe(false);
  });

  it("validates reservation payloads", () => {
    expect(reservationSchema.safeParse({ waterPointId: "wp-1", containersCount: 2 }).success).toBe(true);
    expect(reservationSchema.safeParse({ waterPointId: "", containersCount: 0 }).success).toBe(false);
  });
});
