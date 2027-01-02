import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie, getSessionCookieName, revokeSessionToken } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;
  if (token) await revokeSessionToken(token).catch(() => undefined);
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res, request);
  return res;
}
