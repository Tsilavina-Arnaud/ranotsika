import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { authSecret } from "@/lib/env";

const secret = new TextEncoder().encode(authSecret());
const cookieName = process.env.AUTH_COOKIE_NAME || "ranotsika_session";

const protectedPagePrefixes = ["/app", "/mpitantana", "/admin"];

const publicApiPrefixes = [
  "/api/auth/login",
  "/api/auth/register",
  "/api/auth/logout",
  "/api/auth/me",
  "/api/health",
  "/api/plans",
  "/api/water-points",
  "/api/payment-numbers",
  "/api/webhooks",
  "/api/worker/run",
];

function isPublicApi(pathname: string) {
  return publicApiPrefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

function isStaticAsset(pathname: string) {
  return (
    pathname.startsWith("/_next/static") ||
    pathname.startsWith("/_next/image") ||
    /\.(png|svg|ico|webmanifest|css|js)$/i.test(pathname)
  );
}

function prefixMatch(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

async function hasValidJwt(token: string) {
  try {
    await jwtVerify(token, secret);
    return true;
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isStaticAsset(pathname)) return NextResponse.next();

  const token = request.cookies.get(cookieName)?.value;
  const hasToken = Boolean(token && (await hasValidJwt(token)));

  if (pathname.startsWith("/api/")) {
    if (isPublicApi(pathname)) return NextResponse.next();
    if (!hasToken) {
      return NextResponse.json({ error: "Tsy nahazo alalana." }, { status: 401 });
    }
    return NextResponse.next();
  }

  const isProtectedPage = protectedPagePrefixes.some((prefix) => prefixMatch(pathname, prefix));
  if (isProtectedPage && !hasToken) {
    const loginUrl = new URL("/miditra", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Auth pages are intentionally never redirected from the proxy: a valid JWT alone
  // does not prove that the PostgreSQL session is still active. The auth pages perform
  // the definitive session check and redirect cleanly without redirect loops.
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.png$|.*\\.svg$|.*\\.ico$|.*\\.webmanifest$|.*\\.css$|.*\\.js$).*)"],
};
