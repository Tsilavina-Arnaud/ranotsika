import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rate-limit";
import { isSession, realtimeError, requireRealtimeSession } from "@/lib/realtime/api";
import { searchRecipients } from "@/lib/realtime/recipients";

export async function GET(request: NextRequest) {
  const session = await requireRealtimeSession();
  if (!isSession(session)) return session;
  const limit = await rateLimit(`recipient_search:${session.id}`, 60, 60 * 1000, { failClosed: false });
  if (!limit.ok) return realtimeError(new Error("RATE_LIMITED"));
  const q = request.nextUrl.searchParams.get("q") ?? "";
  const page = Number.parseInt(request.nextUrl.searchParams.get("page") || "1", 10) || 1;
  const pageSize = Number.parseInt(request.nextUrl.searchParams.get("pageSize") || "10", 10) || 10;
  return NextResponse.json(await searchRecipients(session, q, page, pageSize));
}
