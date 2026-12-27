import { jwtVerify } from "jose";
import { prisma } from "./prisma";
import { env } from "./env";
import type { UserRole } from "@prisma/client";

const secret = new TextEncoder().encode(env.AUTH_SECRET);
export const cookieName = env.AUTH_COOKIE_NAME;

export type SessionUser = {
  id: string;
  role: UserRole;
  phone: string;
  fullName: string;
  mustChangePassword: boolean;
  status: string;
  fokontany: string | null;
  neighborhood: string | null;
};

async function hashToken(token: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function validateSessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, secret);
    const sub = (payload as { sub?: string }).sub;
    if (!sub) return null;
    const tokenHash = await hashToken(token);
    const session = await prisma.session.findUnique({ where: { tokenHash } });
    if (!session || session.expiresAt <= new Date()) return null;
    const user = await prisma.user.findUnique({
      where: { id: sub },
      select: {
        id: true,
        fullName: true,
        phone: true,
        role: true,
        status: true,
        mustChangePassword: true,
        deletedAt: true,
        fokontany: true,
        neighborhood: true,
      },
    });
    if (!user || user.deletedAt || user.status !== "ACTIVE") return null;
    return {
      id: user.id,
      role: user.role,
      phone: user.phone,
      fullName: user.fullName,
      mustChangePassword: user.mustChangePassword,
      status: user.status,
      fokontany: user.fokontany ?? null,
      neighborhood: user.neighborhood ?? null,
    };
  } catch {
    return null;
  }
}
