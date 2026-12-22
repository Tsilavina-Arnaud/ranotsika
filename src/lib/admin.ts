import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function requireSuperAdmin() {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "SUPER_ADMIN") redirect(session.role === "MANAGER" ? "/mpitantana" : "/app");
  return session;
}

export async function audit(actorId: string | undefined, action: string, entityType: string, entityId?: string, details?: unknown) {
  await prisma.auditLog.create({
    data: { actorId, action, entityType, entityId, details: details as never },
  });
}
