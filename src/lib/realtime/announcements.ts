import { randomUUID } from "node:crypto";
import { ConversationType, NotificationType, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import type { AuthSession } from "@/lib/authz";
import { publishRealtimeEvent } from "./publish";
import { conversationRoom, userRoom } from "./rooms";
import { dispatchNotification } from "./notifications";
import { serializeMessage } from "./messaging";

export async function createAnnouncement(
  session: AuthSession,
  input: { titleMg: string; body: string; audience: "ALL_USERS" | "MANAGERS" | "WATER_POINT"; waterPointId?: string },
) {
  const limit = await rateLimit(`announcement:${session.id}`, 10, 10 * 60 * 1000, { failClosed: false });
  if (!limit.ok) throw new Error("RATE_LIMITED");

  let recipientIds: string[] = [];
  let waterPointId: string | null = null;

  if (session.role === "SUPER_ADMIN") {
    if (input.audience === "WATER_POINT") {
      if (!input.waterPointId) throw new Error("WATER_POINT_REQUIRED");
      waterPointId = input.waterPointId;
      const entries = await prisma.queueEntry.findMany({
        where: { waterPointId, userId: { not: null } },
        select: { userId: true },
        distinct: ["userId"],
      });
      recipientIds = entries.map((e) => e.userId!).filter(Boolean);
    } else {
      const roles: UserRole[] = input.audience === "MANAGERS" ? [UserRole.MANAGER] : [UserRole.USER, UserRole.MANAGER];
      const users = await prisma.user.findMany({
        where: { role: { in: roles }, status: "ACTIVE", deletedAt: null },
        select: { id: true },
      });
      recipientIds = users.map((u) => u.id);
    }
  } else if (session.role === "MANAGER") {
    if (input.audience !== "WATER_POINT" || !input.waterPointId) throw new Error("FORBIDDEN");
    const owned = await prisma.waterPointManager.count({
      where: { userId: session.id, waterPointId: input.waterPointId },
    });
    if (owned === 0) throw new Error("FORBIDDEN");
    waterPointId = input.waterPointId;
    const entries = await prisma.queueEntry.findMany({
      where: { waterPointId, userId: { not: null } },
      select: { userId: true },
      distinct: ["userId"],
    });
    recipientIds = entries.map((e) => e.userId!).filter(Boolean);
  } else {
    throw new Error("FORBIDDEN");
  }

  recipientIds = [...new Set(recipientIds)].filter((id) => id !== session.id);
  if (recipientIds.length === 0) throw new Error("NO_RECIPIENTS");

  const prefs = await prisma.notificationPreference.findMany({
    where: { userId: { in: recipientIds } },
    select: { userId: true, announcementEnabled: true, inAppEnabled: true },
  });
  const prefMap = new Map(prefs.map((p) => [p.userId, p]));
  const notifiable = new Set(
    recipientIds.filter((id) => {
      const pref = prefMap.get(id);
      return !pref || (pref.announcementEnabled && pref.inAppEnabled);
    }),
  );
  const notificationIds = recipientIds.filter((id) => notifiable.has(id)).map(() => randomUUID());

  const conversation = await prisma.conversation.create({
    data: {
      type: ConversationType.ANNOUNCEMENT,
      titleMg: input.titleMg,
      waterPointId,
      createdById: session.id,
      participants: {
        create: [{ userId: session.id }, ...recipientIds.map((userId) => ({ userId }))],
      },
    },
  });

  const notificationsData = recipientIds
    .filter((id) => notifiable.has(id))
    .map((userId, index) => ({
      id: notificationIds[index],
      userId,
      type: NotificationType.ANNOUNCEMENT,
      titleMg: input.titleMg,
      messageMg: input.body.length > 160 ? `${input.body.slice(0, 157)}…` : input.body,
      metadata: { conversationId: conversation.id, audience: input.audience, waterPointId },
    }));

  const message = await prisma.$transaction(async (tx) => {
    const created = await tx.message.create({
      data: { conversationId: conversation.id, senderId: session.id, body: input.body },
      include: { sender: { select: { fullName: true, role: true } } },
    });
    await tx.conversation.update({
      where: { id: conversation.id },
      data: { lastMessageAt: created.createdAt, lastMessagePreview: input.body.slice(0, 160) },
    });
    if (notificationsData.length > 0) await tx.notification.createMany({ data: notificationsData });
    return created;
  });

  const payload = serializeMessage(message);
  await publishRealtimeEvent({ event: "message:new", room: conversationRoom(conversation.id), data: payload });
  for (const userId of recipientIds) {
    await publishRealtimeEvent({ event: "message:new", room: userRoom(userId), data: payload });
  }
  const createdNotifications = await prisma.notification.findMany({
    where: { id: { in: notificationIds } },
  });
  for (const notification of createdNotifications) {
    await dispatchNotification(notification);
  }

  return { conversationId: conversation.id, messageId: message.id, recipients: recipientIds.length };
}
