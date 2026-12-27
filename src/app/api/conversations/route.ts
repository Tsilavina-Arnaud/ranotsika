import { NextRequest, NextResponse } from "next/server";
import { getConversationSummaries, ensureConversation } from "@/lib/realtime/messaging";
import { createConversationSchema } from "@/lib/realtime/validation";
import { isSession, realtimeError, requireRealtimeSession } from "@/lib/realtime/api";

export async function GET(request: NextRequest) {
  const session = await requireRealtimeSession();
  if (!isSession(session)) return session;
  const q = request.nextUrl.searchParams.get("q") ?? "";
  const page = Number.parseInt(request.nextUrl.searchParams.get("page") || "1", 10) || 1;
  const pageSize = Number.parseInt(request.nextUrl.searchParams.get("pageSize") || "20", 10) || 20;
  return NextResponse.json(await getConversationSummaries(session.id, q, page, pageSize));
}

export async function POST(request: NextRequest) {
  const session = await requireRealtimeSession();
  if (!isSession(session)) return session;
  const parsed = createConversationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Fangatahana tsy mety." }, { status: 400 });
  try {
    const conversationId = await ensureConversation(session, parsed.data);
    return NextResponse.json({ id: conversationId }, { status: 201 });
  } catch (error) {
    return realtimeError(error, error instanceof Error && error.message === "FORBIDDEN" ? 403 : 400);
  }
}
