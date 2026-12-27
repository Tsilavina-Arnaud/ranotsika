import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import type { AuthSession } from "@/lib/authz";

export async function requireRealtimeSession(): Promise<AuthSession | NextResponse> {
  const session = await getSession();
  if (!session || session.mustChangePassword) {
    return NextResponse.json({ error: "Tsy nahazo alalana." }, { status: 401 });
  }
  return { id: session.id, role: session.role };
}

export function isSession(value: AuthSession | NextResponse): value is AuthSession {
  return !(value instanceof NextResponse);
}

export function realtimeError(error: unknown, status = 400) {
  const code = error instanceof Error ? error.message : "UNKNOWN";
  const messages: Record<string, string> = {
    FORBIDDEN: "Tsy nahazo alalana amin’ity hafatra ity ianao.",
    RATE_LIMITED: "Maro loatra ny hafatra nalefa. Andramo indray afaka fotoana fohy.",
    INVALID_BODY: "Tsy mety ny votoatin’ny hafatra.",
    WATER_POINT_REQUIRED: "Mifidiana toerana fakana rano.",
    NO_RECIPIENTS: "Tsy misy mpandray amin’ity fampandrenesana ity.",
  };
  return NextResponse.json({ error: messages[code] ?? "Tsy afaka manatanteraka ity fangatahana ity." }, { status: code === "RATE_LIMITED" ? 429 : status });
}
