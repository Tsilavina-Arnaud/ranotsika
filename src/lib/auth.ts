import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { cache } from "react";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "./prisma";
import { authSecret, isProductionEnv } from "./env";
import { UserRole } from "@prisma/client";
import { createHash, randomUUID } from "node:crypto";
import { validateSessionToken, cookieName } from "./session";

export type SessionPayload = {
  sub: string;
  role: UserRole;
  phone: string;
  name: string;
};

export async function createSessionToken(payload: SessionPayload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setJti(randomUUID())
    .setExpirationTime("7d")
    .sign(new TextEncoder().encode(authSecret()));
}

export async function readSessionToken(token: string) {
  const { payload } = await jwtVerify(token, new TextEncoder().encode(authSecret()));
  return payload as unknown as SessionPayload & { exp: number; iat: number };
}

function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function registerSession(userId: string, token: string, expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)) {
  await prisma.session.create({
    data: { userId, tokenHash: hashSessionToken(token), expiresAt },
  });
}

export async function revokeSessionToken(token: string) {
  await prisma.session.deleteMany({ where: { tokenHash: hashSessionToken(token) } });
}

export async function revokeAllUserSessions(userId: string, exceptToken?: string) {
  const exceptHash = exceptToken ? hashSessionToken(exceptToken) : null;
  await prisma.session.deleteMany({
    where: { userId, ...(exceptHash ? { tokenHash: { not: exceptHash } } : {}) },
  });
}

export const getSession = cache(async () => {
  const cookieStore = await cookies();
  const token = cookieStore.get(cookieName)?.value;
  if (!token) return null;
  return validateSessionToken(token);
});

export async function requireRole(roles: UserRole[]) {
  const session = await getSession();
  if (!session || !roles.includes(session.role)) return null;
  return session;
}

export function dashboardForRole(role: UserRole) {
  if (role === "SUPER_ADMIN") return "/admin";
  if (role === "MANAGER") return "/mpitantana";
  return "/app";
}

export function destinationForSession(session: { role: UserRole; mustChangePassword: boolean }) {
  return session.mustChangePassword ? "/ovaina-tenimiafina" : dashboardForRole(session.role);
}

function secureCookie(request?: NextRequest) {
  if (!isProductionEnv()) return false;
  if (!request) return true;
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  return forwardedProto === "https" || request.nextUrl.protocol === "https:";
}

export function setSessionCookie(response: NextResponse, token: string, request?: NextRequest) {
  response.cookies.set({
    name: cookieName,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookie(request),
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function getSessionCookieName() {
  return cookieName;
}

export function clearSessionCookie(response: NextResponse, request?: NextRequest) {
  response.cookies.set({
    name: cookieName,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookie(request),
    path: "/",
    maxAge: 0,
  });
}


