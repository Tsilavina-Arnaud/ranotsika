import { NextRequest, NextResponse } from "next/server";
import { createMessageInConversation, getConversationMessages } from "@/lib/realtime/messaging";
import { canAccessConversation } from "@/lib/realtime/authz";
import { createMessageSchema } from "@/lib/realtime/validation";
import { isSession, realtimeError, requireRealtimeSession } from "@/lib/realtime/api";

export async function GET(
  request: NextRequest,
  context: RouteContext<"/api/conversations/[id]/messages">,
) {
  const session = await requireRealtimeSession();
  if (!isSession(session)) return session;
  const { id } = await context.params;
  if (!(await canAccessConversation(session, id))) {
    return NextResponse.json({ error: "Tsy nahazo alalana." }, { status: 403 });
  }
  const before = request.nextUrl.searchParams.get("before") ?? undefined;
  const take = Number.parseInt(request.nextUrl.searchParams.get("take") || "30", 10) || 30;
  const result = await getConversationMessages(session.id, id, before, take);
  if (!result) return NextResponse.json({ error: "Tsy nahazo alalana." }, { status: 403 });
  return NextResponse.json(result);
}

export async function POST(
  request: NextRequest,
  context: RouteContext<"/api/conversations/[id]/messages">,
) {
  const session = await requireRealtimeSession();
  if (!isSession(session)) return session;
  const { id } = await context.params;
  const parsed = createMessageSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Tsy mety ny hafatra." }, { status: 400 });
  try {
    const message = await createMessageInConversation(session, id, parsed.data.body, parsed.data.clientNonce);
    return NextResponse.json({ data: message }, { status: 201 });
  } catch (error) {
    return realtimeError(error);
  }
}
