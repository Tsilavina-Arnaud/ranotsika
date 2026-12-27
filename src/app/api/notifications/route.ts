import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { publishRealtimeEvent } from "@/lib/realtime/publish";
import { userRoom } from "@/lib/realtime/rooms";
import { dispatchUnreadCounts, getUnreadMessageCount, getUnreadNotificationCount, serializeNotification } from "@/lib/realtime/notifications";
import { isSession, requireRealtimeSession } from "@/lib/realtime/api";

export async function GET(request: NextRequest) {
  const session = await requireRealtimeSession();
  if (!isSession(session)) return session;

  const page = Math.max(1, Number.parseInt(request.nextUrl.searchParams.get("page") || "1", 10) || 1);
  const take = Math.min(50, Math.max(5, Number.parseInt(request.nextUrl.searchParams.get("pageSize") || "20", 10) || 20));
  const [data, total, unreadNotifications, unreadMessages, preferences] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: session.id },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * take,
      take,
    }),
    prisma.notification.count({ where: { userId: session.id } }),
    getUnreadNotificationCount(session.id),
    getUnreadMessageCount(session.id),
    prisma.notificationPreference.findUnique({ where: { userId: session.id } }),
  ]);

  return NextResponse.json({
    data: data.map(serializeNotification),
    total,
    page,
    pageSize: take,
    unreadNotifications,
    unreadMessages,
    preferences: preferences ?? {
      inAppEnabled: true,
      soundEnabled: true,
      desktopEnabled: true,
      messageNotificationsEnabled: true,
      announcementEnabled: true,
      queueNotificationsEnabled: true,
    },
  });
}

const postSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("read-all") }),
  z.object({ action: z.literal("read"), ids: z.array(z.string().min(1).max(64)).max(100) }),
  z.object({
    action: z.literal("preferences"),
    inAppEnabled: z.boolean().optional(),
    soundEnabled: z.boolean().optional(),
    desktopEnabled: z.boolean().optional(),
    messageNotificationsEnabled: z.boolean().optional(),
    announcementEnabled: z.boolean().optional(),
    queueNotificationsEnabled: z.boolean().optional(),
  }),
]);

export async function POST(request: NextRequest) {
  const session = await requireRealtimeSession();
  if (!isSession(session)) return session;

  const parsed = postSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Fangatahana tsy mety." }, { status: 400 });
  const body = parsed.data;

  if (body.action === "read-all") {
    const result = await prisma.notification.updateMany({
      where: { userId: session.id, isRead: false },
      data: { isRead: true },
    });
    await publishRealtimeEvent({
      event: "notification:read-all",
      room: userRoom(session.id),
      data: { readAt: new Date().toISOString() },
    });
    await dispatchUnreadCounts(session.id);
    return NextResponse.json({ ok: true, count: result.count });
  }

  if (body.action === "read") {
    const result = await prisma.notification.updateMany({
      where: { userId: session.id, id: { in: body.ids }, isRead: false },
      data: { isRead: true },
    });
    await publishRealtimeEvent({
      event: "notification:read",
      room: userRoom(session.id),
      data: { ids: body.ids },
    });
    await dispatchUnreadCounts(session.id);
    return NextResponse.json({ ok: true, count: result.count });
  }

  const values = {
    inAppEnabled: body.inAppEnabled,
    soundEnabled: body.soundEnabled,
    desktopEnabled: body.desktopEnabled,
    messageNotificationsEnabled: body.messageNotificationsEnabled,
    announcementEnabled: body.announcementEnabled,
    queueNotificationsEnabled: body.queueNotificationsEnabled,
  };
  const preferences = await prisma.notificationPreference.upsert({
    where: { userId: session.id },
    create: { userId: session.id, ...values },
    update: values,
  });
  return NextResponse.json({ ok: true, preferences });
}
