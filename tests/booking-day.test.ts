import { describe, expect, it } from "vitest";
import { resolveBookingDay } from "@/lib/booking-day";
import { serviceMidnightFromDateKey } from "@/lib/timezone";

describe("resolveBookingDay", () => {
  it("uses today's queue before the cutoff hour", () => {
    const result = resolveBookingDay({ dateKey: "2026-12-30", localHour: 17, cutoffHour: 18 });
    expect(result.dateKey).toBe("2026-12-30");
    expect(result.isTomorrow).toBe(false);
    expect(result.queueDate).toEqual(serviceMidnightFromDateKey("2026-12-30"));
    expect(result.cutoffHour).toBe(18);
  });

  it("switches to tomorrow's queue at the cutoff hour", () => {
    const result = resolveBookingDay({ dateKey: "2026-12-30", localHour: 18, cutoffHour: 18 });
    expect(result.dateKey).toBe("2026-12-31");
    expect(result.isTomorrow).toBe(true);
    expect(result.queueDate).toEqual(serviceMidnightFromDateKey("2026-12-31"));
  });

  it("keeps late-evening bookings in tomorrow's queue", () => {
    const result = resolveBookingDay({ dateKey: "2026-12-30", localHour: 23, cutoffHour: 18 });
    expect(result.dateKey).toBe("2026-12-31");
    expect(result.isTomorrow).toBe(true);
  });

  it("honors a custom cutoff hour", () => {
    expect(resolveBookingDay({ dateKey: "2026-12-30", localHour: 19, cutoffHour: 20 }).isTomorrow).toBe(false);
    expect(resolveBookingDay({ dateKey: "2026-12-30", localHour: 20, cutoffHour: 20 }).dateKey).toBe("2026-12-31");
  });

  it("handles year boundary", () => {
    const result = resolveBookingDay({ dateKey: "2026-12-31", localHour: 18, cutoffHour: 18 });
    expect(result.dateKey).toBe("2027-01-01");
    expect(result.queueDate).toEqual(serviceMidnightFromDateKey("2027-01-01"));
  });
});
