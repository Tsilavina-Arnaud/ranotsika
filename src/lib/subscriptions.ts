import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { dateKeyInServiceTimeZone, serviceMidnightFromDateKey } from "./timezone";

export function activeSubscriptionWhere(userId: string): Prisma.SubscriptionWhereInput {
  return {
    userId,
    status: "ACTIVE",
    OR: [{ endsAt: null }, { endsAt: { gte: new Date() } }],
  };
}

export function nextMonthBoundary(now: Date = new Date()): Date {
  const [year, month] = dateKeyInServiceTimeZone(now).split("-").map(Number);
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  return serviceMidnightFromDateKey(`${nextYear}-${String(nextMonth).padStart(2, "0")}-01`);
}

export async function ensureActiveSubscription(
  userId: string,
  client: Prisma.TransactionClient | typeof prisma = prisma,
) {
  const existing = await client.subscription.findFirst({
    where: activeSubscriptionWhere(userId),
    include: { plan: true },
    orderBy: { createdAt: "desc" },
  });
  if (existing) return existing;

  const freePlan = await client.subscriptionPlan.findFirst({ where: { code: "FREE", isActive: true } });
  if (!freePlan) return null;

  const now = new Date();
  return client.subscription.create({
    data: {
      userId,
      planId: freePlan.id,
      status: "ACTIVE",
      startsAt: now,
      endsAt: nextMonthBoundary(now),
      remainingReservations: freePlan.monthlyQuota ?? 5,
      notes: "Famandrihana maimaim-poana isam-bolana",
    },
    include: { plan: true },
  });
}

export function subscriptionValidity(endsAt: Date | null): string {
  return endsAt ? `Hatramin'ny ${endsAt.toLocaleDateString("fr-MG")}` : "Mandra-pahalany ny isa famandrihana";
}
