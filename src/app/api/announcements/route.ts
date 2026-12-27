import { NextRequest, NextResponse } from "next/server";
import { createAnnouncement } from "@/lib/realtime/announcements";
import { announcementSchema } from "@/lib/realtime/validation";
import { isSession, realtimeError, requireRealtimeSession } from "@/lib/realtime/api";

export async function POST(request: NextRequest) {
  const session = await requireRealtimeSession();
  if (!isSession(session)) return session;
  const parsed = announcementSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Fangatahana tsy mety." }, { status: 400 });
  try {
    const result = await createAnnouncement(session, parsed.data);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return realtimeError(error, error instanceof Error && error.message === "FORBIDDEN" ? 403 : 400);
  }
}
