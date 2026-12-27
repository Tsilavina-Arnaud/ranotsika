import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { env } from "@/lib/env";

const secret = new TextEncoder().encode(env.AUTH_SECRET);
const cookieName = env.AUTH_COOKIE_NAME;

const protectedPagePrefixes = ["/app", "/mpitantana", "/admin"];

const authPages = [
  "/miditra",
  "/misoratra-anarana",
  "/manamarina-kaonty",
  "/ovaina-tenimiafina",
  "/hadino-tenimiafina",
];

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

function dashboardByRole(role: string) {
  if (role === "SUPER_ADMIN") return "/admin";
  if (role === "MANAGER") return "/mpitantana";
  return "/app";
}

async function readToken(token: string) {
  const { payload } = await jwtVerify(token, secret);
  return payload as { sub?: string; role?: string; exp?: number };
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isStaticAsset(pathname)) return NextResponse.next();

  const token = request.cookies.get(cookieName)?.value;
  let session: { sub?: string; role?: string; exp?: number } | null = null;
  if (token) {
    try {
      session = await readToken(token);
    } catch {
      session = null;
    }
  }
  const isAuthenticated = !!session;

  if (pathname.startsWith("/api/")) {
    if (isPublicApi(pathname)) return NextResponse.next();
    if (!isAuthenticated) {
      return NextResponse.json({ error: "Tsy nahazo alalana." }, { status: 401 });
    }
    return NextResponse.next();
  }

  const isProtectedPage = protectedPagePrefixes.some((prefix) => prefixMatch(pathname, prefix));
  if (isProtectedPage && !isAuthenticated) {
    const loginUrl = new URL("/miditra", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const isAuthPage = authPages.some((prefix) => prefixMatch(pathname, prefix));
  if (isAuthPage && isAuthenticated && session?.role) {
    return NextResponse.redirect(new URL(dashboardByRole(session.role), request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.png$|.*\\.svg$|.*\\.ico$|.*\\.webmanifest$|.*\\.css$|.*\\.js$).*)"],
};
