import { randomUUID } from "node:crypto";
import { ConversationType, NotificationType, Prisma, type UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";
import type { AuthSession } from "@/lib/authz";
import { publishRealtimeEvent } from "./publish";
import { conversationRoom, userRoom } from "./rooms";
import { dispatchNotification, dispatchUnreadCounts } from "./notifications";
import { getPresenceMap, getLastSeenMap } from "./presence";
import { canStartConversationWith, directConversationKey } from "./authz";
import { sanitizeMessageBody } from "./validation";

type MessageWithSender = {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  clientNonce: string | null;
  deliveredAt: Date | null;
  createdAt: Date;
  sender: { fullName: string; role: UserRole };
  reads?: { userId: string; readAt: Date }[];
};

export function serializeMessage(message: MessageWithSender) {
  return {
    id: message.id,
    conversationId: message.conversationId,
    senderId: message.senderId,
    senderName: message.sender.fullName,
    senderRole: message.sender.role,
    body: message.body,
    clientNonce: message.clientNonce,
    deliveredAt: message.deliveredAt?.toISOString() ?? null,
    createdAt: message.createdAt.toISOString(),
    reads: message.reads?.map((r) => ({ userId: r.userId, readAt: r.readAt.toISOString() })) ?? [],
  };
}

async function buildSummaries(userId: string, conversationIds: string[]) {
  if (conversationIds.length === 0) return [];
  const conversations = await prisma.conversation.findMany({
    where: { id: { in: conversationIds } },
    include: {
      participants: { include: { user: { select: { id: true, fullName: true, role: true } } } },
    },
    orderBy: [{ lastMessageAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
  });

  const myParticipations = await prisma.conversationParticipant.findMany({
    where: { userId, conversationId: { in: conversationIds } },
    select: { conversationId: true, lastReadAt: true },
  });
  const readByConversation = new Map(myParticipations.map((p) => [p.conversationId, p.lastReadAt]));

  const unreadCounts = await Promise.all(
    conversations.map(async (c) => {
      const lastReadAt = readByConversation.get(c.id) ?? null;
      return prisma.message.count({
        where: {
          conversationId: c.id,
          senderId: { not: userId },
          deletedAt: null,
          ...(lastReadAt ? { createdAt: { gt: lastReadAt } } : {}),
        },
      });
    }),
  );

  const userIds = [...new Set(conversations.flatMap((c) => c.participants.map((p) => p.userId)))];
  const [presence, lastSeen] = await Promise.all([getPresenceMap(userIds), getLastSeenMap(userIds)]);

  return conversations.map((c, index) => ({
    id: c.id,
    type: c.type,
    titleMg: c.titleMg,
    waterPointId: c.waterPointId,
    lastMessageAt: c.lastMessageAt?.toISOString() ?? null,
    lastMessagePreview: c.lastMessagePreview,
    unreadCount: unreadCounts[index] ?? 0,
    participants: c.participants.map((p) => ({
      id: p.userId,
      fullName: p.user.fullName,
      role: p.user.role,
      online: presence[p.userId] ?? false,
      lastSeenAt: presence[p.userId] ? null : lastSeen[p.userId] ?? null,
    })),
  }));
}

export async function getConversationSummaries(userId: string, q = "", page = 1, pageSize = 20) {
  const participations = await prisma.conversationParticipant.findMany({
    where: { userId, conversation: { isActive: true } },
    select: { conversationId: true },
  });
  let summaries = await buildSummaries(userId, participations.map((p) => p.conversationId));
  const term = q.trim().toLowerCase();
  if (term) {
    summaries = summaries.filter((s) =>
      [s.titleMg, s.lastMessagePreview, ...s.participants.map((p) => p.fullName)]
        .filter(Boolean)
        .some((value) => (value as string).toLowerCase().includes(term)),
    );
  }
  const take = Math.min(50, Math.max(5, pageSize));
  const total = summaries.length;
  return { data: summaries.slice((page - 1) * take, page * take), total, page, pageSize: take };
}

export async function getConversationMessages(userId: string, conversationId: string, before?: string, take = 30) {
  const participant = await prisma.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId, userId } },
    select: { id: true },
  });
  if (!participant) return null;

  const limit = Math.min(50, Math.max(5, take));
  let cursorDate: Date | undefined;
  if (before) {
    const cursor = await prisma.message.findFirst({
      where: { id: before, conversationId },
      select: { createdAt: true },
    });
    if (cursor) cursorDate = cursor.createdAt;
  }
  const rows = await prisma.message.findMany({
    where: {
      conversationId,
      deletedAt: null,
      ...(cursorDate
        ? { OR: [{ createdAt: { lt: cursorDate } }, { createdAt: cursorDate, id: { lt: before } }] }
        : {}),
    },
    include: {
      sender: { select: { fullName: true, role: true } },
      reads: { select: { userId: true, readAt: true } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
  });
  const hasMore = rows.length > limit;
  const page = rows.slice(0, limit).reverse();
  return {
    data: page.map(serializeMessage),
    nextCursor: hasMore ? page[0]?.id ?? null : null,
  };
}

async function publishConversationUpdated(conversationId: string) {
  const allParticipantIds = await prisma.conversationParticipant.findMany({
    where: { conversationId },
    select: { userId: true },
  });
  const ids = allParticipantIds.map((p) => p.userId);
  const summaries = await Promise.all(ids.map((id) => buildSummaries(id, [conversationId])));
  for (let i = 0; i < ids.length; i += 1) {
    const summary = summaries[i]?.[0];
    if (summary) {
      await publishRealtimeEvent({
        event: "conversation:updated",
        room: userRoom(ids[i]),
        data: summary,
      });
    }
  }
}

export async function ensureConversation(
  session: AuthSession,
  input: { partnerId?: string; type: "DIRECT" | "SUPPORT" },
) {
  const admins = await prisma.user.findMany({
    where: { role: "SUPER_ADMIN", status: "ACTIVE", deletedAt: null },
    select: { id: true },
  });

  let key: string;
  let participantIds: string[];
  let type: ConversationType;
  let titleMg: string | null;

  if (input.type === "SUPPORT") {
    if (session.role === "SUPER_ADMIN") {
      if (!input.partnerId || !(await canStartConversationWith(session, input.partnerId))) {
        throw new Error("FORBIDDEN");
      }
      key = directConversationKey("SUPPORT", [input.partnerId]);
      participantIds = [...new Set([input.partnerId, ...admins.map((a) => a.id)])];
      type = "SUPPORT";
      const partner = await prisma.user.findUnique({ where: { id: input.partnerId }, select: { fullName: true } });
      titleMg = `Fanohanana • ${partner?.fullName ?? ""}`.trim();
    } else {
      key = directConversationKey("SUPPORT", [session.id]);
      participantIds = [...new Set([session.id, ...admins.map((a) => a.id)])];
      type = "SUPPORT";
      titleMg = "Fanohanana Ranotsika";
    }
  } else {
    const partnerId = input.partnerId;
    if (!partnerId || !(await canStartConversationWith(session, partnerId))) throw new Error("FORBIDDEN");
    key = directConversationKey("DIRECT", [session.id, partnerId]);
    participantIds = [session.id, partnerId];
    type = "DIRECT";
    const partner = await prisma.user.findUnique({ where: { id: partnerId }, select: { fullName: true } });
    titleMg = partner?.fullName ?? null;
  }

  const conversation = await prisma.conversation.upsert({
    where: { key },
    create: { key, type, titleMg },
    update: {},
  });
  await prisma.conversationParticipant.createMany({
    data: participantIds.map((userId) => ({ conversationId: conversation.id, userId })),
    skipDuplicates: true,
  });

  for (const userId of participantIds) {
    await publishRealtimeEvent({
      event: "conversation:new",
      room: userRoom(userId),
      data: { conversationId: conversation.id },
    });
  }
  await publishConversationUpdated(conversation.id);
  return conversation.id;
}

export async function createMessageInConversation(
  session: AuthSession,
  conversationId: string,
  rawBody: string,
  clientNonce?: string,
) {
  const limit = await rateLimit(`message:${session.id}`, 30, 10 * 60 * 1000, { failClosed: false });
  if (!limit.ok) throw new Error("RATE_LIMITED");

  const body = sanitizeMessageBody(rawBody);
  if (!body || body.length > 2000) throw new Error("INVALID_BODY");

  const participant = await prisma.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId, userId: session.id } },
    select: { id: true },
  });
  if (!participant) throw new Error("FORBIDDEN");

  if (clientNonce) {
    const existing = await prisma.message.findUnique({
      where: { conversationId_senderId_clientNonce: { conversationId, senderId: session.id, clientNonce } },
      include: { sender: { select: { fullName: true, role: true } }, reads: { select: { userId: true, readAt: true } } },
    });
    if (existing) return serializeMessage(existing);
  }

  const recipients = await prisma.conversationParticipant.findMany({
    where: { conversationId, userId: { not: session.id } },
    include: {
      user: {
        select: {
          id: true,
          status: true,
          deletedAt: true,
          notificationPreference: { select: { messageNotificationsEnabled: true, inAppEnabled: true } },
        },
      },
    },
  });

  const notificationsToCreate = recipients
    .filter((r) => !r.notificationMuted && r.user.status === "ACTIVE" && !r.user.deletedAt && r.user.notificationPreference?.messageNotificationsEnabled !== false && r.user.notificationPreference?.inAppEnabled !== false)
    .map((r) => ({
      id: randomUUID(),
      userId: r.userId,
      type: NotificationType.MESSAGE_RECEIVED,
      titleMg: "Hafatra vaovao",
      messageMg: body.length > 120 ? `${body.slice(0, 117)}…` : body,
      metadata: { conversationId },
    }));

  let message: MessageWithSender;
  try {
    message = await prisma.$transaction(async (tx) => {
      const created = await tx.message.create({
        data: { conversationId, senderId: session.id, body, clientNonce: clientNonce ?? null },
        include: { sender: { select: { fullName: true, role: true } }, reads: true },
      });
      await tx.messageRead.create({ data: { messageId: created.id, userId: session.id } });
      await tx.conversation.update({
        where: { id: conversationId },
        data: { lastMessageAt: created.createdAt, lastMessagePreview: body.slice(0, 160) },
      });
      if (notificationsToCreate.length > 0) {
        await tx.notification.createMany({ data: notificationsToCreate });
      }
      return created;
    });
  } catch (error) {
    if (clientNonce && error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const existing = await prisma.message.findUnique({
        where: { conversationId_senderId_clientNonce: { conversationId, senderId: session.id, clientNonce } },
        include: { sender: { select: { fullName: true, role: true } }, reads: { select: { userId: true, readAt: true } } },
      });
      if (existing) return serializeMessage(existing);
    }
    throw error;
  }

  const payload = serializeMessage(message);
  await publishRealtimeEvent({ event: "message:new", room: conversationRoom(conversationId), data: payload });
  await publishConversationUpdated(conversationId);

  const createdNotifications = await prisma.notification.findMany({
    where: { id: { in: notificationsToCreate.map((n) => n.id) } },
  });
  for (const notification of createdNotifications) {
    await dispatchNotification(notification);
  }
  const notifiedUserIds = new Set(createdNotifications.map((notification) => notification.userId));
  await Promise.all([
    dispatchUnreadCounts(session.id),
    ...recipients
      .filter((recipient) => !notifiedUserIds.has(recipient.userId))
      .map((recipient) => dispatchUnreadCounts(recipient.userId)),
  ]);
  return payload;
}

export async function markConversationDelivered(session: AuthSession, conversationId: string) {
  const participant = await prisma.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId, userId: session.id } },
    select: { id: true },
  });
  if (!participant) throw new Error("FORBIDDEN");
  const now = new Date();
  const updated = await prisma.message.updateMany({
    where: { conversationId, senderId: { not: session.id }, deliveredAt: null, deletedAt: null },
    data: { deliveredAt: now },
  });
  if (updated.count > 0) {
    const ids = await prisma.message.findMany({
      where: { conversationId, senderId: { not: session.id }, deliveredAt: now },
      select: { id: true },
    });
    await publishRealtimeEvent({
      event: "message:delivered",
      room: conversationRoom(conversationId),
      data: { conversationId, messageIds: ids.map((m) => m.id), deliveredAt: now.toISOString() },
    });
  }
  return updated.count;
}

export async function markConversationRead(session: AuthSession, conversationId: string, upToMessageId?: string) {
  const participant = await prisma.conversationParticipant.findUnique({
    where: { conversationId_userId: { conversationId, userId: session.id } },
    select: { id: true },
  });
  if (!participant) throw new Error("FORBIDDEN");

  const boundary = upToMessageId
    ? await prisma.message.findFirst({ where: { id: upToMessageId, conversationId }, select: { createdAt: true, id: true } })
    : await prisma.message.findFirst({ where: { conversationId }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], select: { createdAt: true, id: true } });
  if (!boundary) return { readAt: new Date().toISOString(), messageIds: [] };

  const now = new Date();
  const messages = await prisma.message.findMany({
    where: {
      conversationId,
      senderId: { not: session.id },
      deletedAt: null,
      OR: [{ createdAt: { lt: boundary.createdAt } }, { createdAt: boundary.createdAt, id: { lte: boundary.id } }],
    },
    select: { id: true },
  });
  const messageIds = messages.map((m) => m.id);
  await prisma.$transaction(async (tx) => {
    if (messageIds.length > 0) {
      await tx.messageRead.createMany({
        data: messageIds.map((messageId) => ({ messageId, userId: session.id, readAt: now })),
        skipDuplicates: true,
      });
    }
    await tx.conversationParticipant.update({
      where: { id: participant.id },
      data: { lastReadAt: now, lastReadMessageId: boundary.id },
    });
  });
  await publishRealtimeEvent({
    event: "message:read",
    room: conversationRoom(conversationId),
    data: { conversationId, messageIds, readAt: now.toISOString(), userId: session.id },
  });
  await dispatchUnreadCounts(session.id);
  return { readAt: now.toISOString(), messageIds };
}
