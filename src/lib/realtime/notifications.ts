import type { Notification } from "@prisma/client";
import { prisma } from "@/lib/prisma";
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
  const participations = await prisma.conversationParticipant.findMany({
    where: { userId, conversation: { isActive: true } },
    select: { conversationId: true, lastReadAt: true },
  });
  if (participations.length === 0) return 0;
  const counts = await Promise.all(
    participations.map((p) =>
      prisma.message.count({
        where: {
          conversationId: p.conversationId,
          senderId: { not: userId },
          deletedAt: null,
          ...(p.lastReadAt ? { createdAt: { gt: p.lastReadAt } } : {}),
        },
      }),
    ),
  );
  return counts.reduce((sum, count) => sum + count, 0);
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
