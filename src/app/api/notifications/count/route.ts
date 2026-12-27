import { NextResponse } from "next/server";
import { getUnreadMessageCount, getUnreadNotificationCount } from "@/lib/realtime/notifications";
import { isSession, requireRealtimeSession } from "@/lib/realtime/api";

export async function GET() {
  const session = await requireRealtimeSession();
  if (!isSession(session)) return session;
  const [unreadNotifications, unreadMessages] = await Promise.all([
    getUnreadNotificationCount(session.id),
    getUnreadMessageCount(session.id),
  ]);
  return NextResponse.json({ unreadNotifications, unreadMessages });
}
