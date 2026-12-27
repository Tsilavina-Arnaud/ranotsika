import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export async function auditLog(args: {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: unknown;
  tx?: Prisma.TransactionClient;
}) {
  const db = args.tx ?? prisma;
  return db.auditLog.create({
    data: {
      actorId: args.actorId ?? null,
      action: args.action,
      entityType: args.entityType,
      entityId: args.entityId ?? null,
      details: (args.details ?? undefined) as never,
    },
  });
}
