import { describe, expect, it } from "vitest";
import { canManageWaterPoint, canViewQueue } from "@/lib/authz";

const admin = { id: "a", role: "SUPER_ADMIN" as const };
const manager = { id: "m", role: "MANAGER" as const };
const user = { id: "u", role: "USER" as const };

describe("RBAC", () => {
  it("allows super admin everywhere", () => {
    expect(canManageWaterPoint(admin, "wp-1", [])).toBe(true);
    expect(canViewQueue(admin, "wp-1", 0, 0)).toBe(true);
  });

  it("restricts managers to assigned water points", () => {
    expect(canManageWaterPoint(manager, "wp-1", ["wp-1"])).toBe(true);
    expect(canManageWaterPoint(manager, "wp-2", ["wp-1"])).toBe(false);
    expect(canViewQueue(manager, "wp-1", 1, 0)).toBe(true);
    expect(canViewQueue(manager, "wp-2", 0, 0)).toBe(false);
  });

  it("restricts users to their own tickets", () => {
    expect(canViewQueue(user, "wp-1", 0, 1)).toBe(true);
    expect(canViewQueue(user, "wp-1", 0, 0)).toBe(false);
  });
});
