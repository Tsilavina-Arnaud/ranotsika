import { Prisma, type UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { AuthSession } from "@/lib/authz";

export function directConversationKey(type: "DIRECT" | "SUPPORT" | "ANNOUNCEMENT", userIds: string[]) {
  return `${type.toLowerCase()}:${[...new Set(userIds)].sort().join(":")}`;
}

export async function canAccessConversation(session: AuthSession, conversationId: string) {
  const participant = await prisma.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId, userId: session.id } },
    select: { id: true },
  });
  return Boolean(participant);
}

export async function getConversationParticipants(conversationId: string) {
  return prisma.conversationParticipant.findMany({
    where: { conversationId },
    select: {
      userId: true,
      notificationMuted: true,
      user: { select: { id: true, fullName: true, role: true, status: true, deletedAt: true } },
    },
  });
}

export async function recipientScopeWhere(session: AuthSession): Promise<Prisma.UserWhereInput> {
  const base: Prisma.UserWhereInput = { status: "ACTIVE", deletedAt: null, id: { not: session.id } };
  if (session.role === "SUPER_ADMIN") return base;

  if (session.role === "MANAGER") {
    const managed = await prisma.waterPointManager.findMany({
      where: { userId: session.id, waterPoint: { deletedAt: null } },
      select: { waterPointId: true },
    });
    const waterPointIds = managed.map((m) => m.waterPointId);
    const or: Prisma.UserWhereInput[] = [{ role: "SUPER_ADMIN" }];
    if (waterPointIds.length > 0) {
      const points = await prisma.waterPoint.findMany({
        where: { id: { in: waterPointIds }, deletedAt: null },
        select: { fokontany: true },
      });
      const fokontanies = [...new Set(points.map((p) => p.fokontany))];
      or.push(
        { role: "MANAGER", managedWaterPoints: { some: { waterPointId: { in: waterPointIds } } } },
        { role: "USER", queueEntries: { some: { waterPointId: { in: waterPointIds } } } },
      );
      if (fokontanies.length > 0) or.push({ role: "USER", fokontany: { in: fokontanies } });
    }
    return { ...base, OR: or };
  }

  const [user, entries] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.id }, select: { fokontany: true } }),
    prisma.queueEntry.findMany({ where: { userId: session.id }, select: { waterPointId: true }, distinct: ["waterPointId"] }),
  ]);
  const waterPointIds = entries.map((e) => e.waterPointId);
  if (user?.fokontany) {
    const matchingPoints = await prisma.waterPoint.findMany({
      where: { fokontany: user.fokontany, deletedAt: null },
      select: { id: true },
    });
    for (const point of matchingPoints) {
      if (!waterPointIds.includes(point.id)) waterPointIds.push(point.id);
    }
  }
  const or: Prisma.UserWhereInput[] = [{ role: "SUPER_ADMIN" }];
  if (waterPointIds.length > 0) {
    or.push({ role: "MANAGER", managedWaterPoints: { some: { waterPointId: { in: waterPointIds } } } });
  }
  return { ...base, OR: or };
}

export async function canStartConversationWith(session: AuthSession, partnerId: string): Promise<boolean> {
  if (partnerId === session.id) return false;
  const scope = await recipientScopeWhere(session);
  const partner = await prisma.user.findFirst({
    where: { AND: [scope, { id: partnerId }] },
    select: { id: true },
  });
  return Boolean(partner);
}

export function conversationTitleFor(role: UserRole, partnerName: string, type: "DIRECT" | "SUPPORT" | "ANNOUNCEMENT") {
  if (type === "ANNOUNCEMENT") return "Fampandrenesana ankapobeny";
  if (type === "SUPPORT") return role === "SUPER_ADMIN" ? `Fanohanana • ${partnerName}` : "Fanohanana Ranotsika";
  return partnerName;
}
