import type { UserRole } from "@prisma/client";

export type AuthSession = { id: string; role: UserRole };

export function canManageWaterPoint(session: AuthSession, waterPointId: string, managedWaterPointIds: string[]) {
  return session.role === "SUPER_ADMIN" || (session.role === "MANAGER" && managedWaterPointIds.includes(waterPointId));
}

export function canViewQueue(session: AuthSession, waterPointId: string, managedCount: number, activeEntryCount: number) {
  if (session.role === "SUPER_ADMIN") return true;
  if (session.role === "MANAGER") return managedCount > 0;
  return activeEntryCount > 0;
}
