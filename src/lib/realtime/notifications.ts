import { Prisma, type Notification } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { log } from "@/lib/logger";
import { publishRealtimeEvent } from "./publish";
import { userRoom } from "./rooms";

export function serializeNotification(notification: Notification) {
  return {
    id: notification.id,
    userId: notification.userId,
    type: notification.type,
    titleMg: notification.titleMg,
    messageMg: notification.messageMg,
    isRead: notification.isRead,
    metadata: notification.metadata ?? undefined,
    createdAt: notification.createdAt.toISOString(),
  };
}

export async function getUnreadNotificationCount(userId: string) {
  return prisma.notification.count({ where: { userId, isRead: false } });
}

export async function getUnreadMessageCount(userId: string) {
  const rows = await prisma.$queryRaw<Array<{ count: number }>>(Prisma.sql`
    SELECT COUNT(*)::int AS count
    FROM "Message" m
    INNER JOIN "ConversationParticipant" p
      ON p."conversationId" = m."conversationId" AND p."userId" = ${userId}
    INNER JOIN "Conversation" c
      ON c."id" = p."conversationId" AND c."isActive" = true
    WHERE m."senderId" <> ${userId}
      AND m."deletedAt" IS NULL
      AND (p."lastReadAt" IS NULL OR m."createdAt" > p."lastReadAt")
  `);
  return rows[0]?.count ?? 0;
}

export async function dispatchUnreadCounts(userId: string) {
  const [unreadNotifications, unreadMessages] = await Promise.all([
    getUnreadNotificationCount(userId),
    getUnreadMessageCount(userId),
  ]);
  await publishRealtimeEvent({
    event: "notification:count",
    room: userRoom(userId),
    data: { unreadNotifications, unreadMessages },
  });
  return { unreadNotifications, unreadMessages };
}

export async function dispatchNotification(notification: Notification) {
  await publishRealtimeEvent({
    event: "notification:new",
    room: userRoom(notification.userId),
    data: serializeNotification(notification),
  });
  await dispatchUnreadCounts(notification.userId);
}

export async function dispatchLatestNotifications(userId: string, since: Date) {
  const notifications = await prisma.notification.findMany({
    where: { userId, createdAt: { gte: since } },
    orderBy: { createdAt: "asc" },
  });
  for (const notification of notifications) {
    await dispatchNotification(notification);
  }
  if (notifications.length === 0) await dispatchUnreadCounts(userId);
  return notifications.length;
}

export function scheduleLatestNotifications(userId: string, since: Date) {
  void dispatchLatestNotifications(userId, since).catch((error) => {
    log("warn", "notification_dispatch_failed", {
      userId,
      message: error instanceof Error ? error.message.slice(0, 200) : "unknown",
    });
  });
}
