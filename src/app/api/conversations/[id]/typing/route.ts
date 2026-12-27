import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";
import { canAccessConversation } from "@/lib/realtime/authz";
import { publishRealtimeEvent } from "@/lib/realtime/publish";
import { conversationRoom } from "@/lib/realtime/rooms";
import { isSession, requireRealtimeSession } from "@/lib/realtime/api";

export async function POST(
  request: NextRequest,
  context: RouteContext<"/api/conversations/[id]/typing">,
) {
  const session = await requireRealtimeSession();
  if (!isSession(session)) return session;
  const { id } = await context.params;
  if (!(await canAccessConversation(session, id))) {
    return NextResponse.json({ error: "Tsy nahazo alalana." }, { status: 403 });
  }
  const body = await request.json().catch(() => ({}));
  const typing = body?.typing !== false;
  if (typing) {
    const limit = await rateLimit(`typing:${session.id}`, 60, 60_000, { failClosed: false });
    if (!limit.ok) return NextResponse.json({ ok: true, throttled: true });
    const profile = await prisma.user.findUnique({ where: { id: session.id }, select: { fullName: true } });
    await publishRealtimeEvent({
      event: "message:typing",
      room: conversationRoom(id),
      data: { conversationId: id, userId: session.id, fullName: profile?.fullName ?? "Mpampiasa" },
    });
  } else {
    await publishRealtimeEvent({
      event: "message:stop-typing",
      room: conversationRoom(id),
      data: { conversationId: id, userId: session.id },
    });
  }
  return NextResponse.json({ ok: true });
}
