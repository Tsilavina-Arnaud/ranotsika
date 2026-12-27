import { Prisma } from "@prisma/client";

export function activeSubscriptionWhere(userId: string): Prisma.SubscriptionWhereInput {
  return {
    userId,
    status: "ACTIVE",
    OR: [{ endsAt: null }, { endsAt: { gte: new Date() } }],
  };
}

export function subscriptionValidity(endsAt: Date | null): string {
  return endsAt ? `Hatramin'ny ${endsAt.toLocaleDateString("fr-MG")}` : "Mandra-pahalany ny isa famandrihana";
}
