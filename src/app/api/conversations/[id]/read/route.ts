import { NextRequest, NextResponse } from "next/server";
import { markConversationRead } from "@/lib/realtime/messaging";
import { isSession, realtimeError, requireRealtimeSession } from "@/lib/realtime/api";

export async function POST(
  request: NextRequest,
  context: RouteContext<"/api/conversations/[id]/read">,
) {
  const session = await requireRealtimeSession();
  if (!isSession(session)) return session;
  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const upToMessageId = typeof body?.messageId === "string" ? body.messageId : undefined;
  try {
    return NextResponse.json(await markConversationRead(session, id, upToMessageId));
  } catch (error) {
    return realtimeError(error, 403);
  }
}
