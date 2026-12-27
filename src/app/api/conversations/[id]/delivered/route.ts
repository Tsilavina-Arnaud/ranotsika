import { NextResponse } from "next/server";
import { markConversationDelivered } from "@/lib/realtime/messaging";
import { isSession, realtimeError, requireRealtimeSession } from "@/lib/realtime/api";

export async function POST(
  _request: Request,
  context: RouteContext<"/api/conversations/[id]/delivered">,
) {
  const session = await requireRealtimeSession();
  if (!isSession(session)) return session;
  const { id } = await context.params;
  try {
    return NextResponse.json({ ok: true, count: await markConversationDelivered(session, id) });
  } catch (error) {
    return realtimeError(error, 403);
  }
}
