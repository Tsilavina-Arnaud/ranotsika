import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { clearSessionCookie, getSessionCookieName, revokeSessionToken } from "@/lib/auth";

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(getSessionCookieName())?.value;
  if (token) await revokeSessionToken(token).catch(() => undefined);
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
