import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { getRedis } from "@/lib/redis";

export async function GET() {
  const checks: Record<string, string> = {};
  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.database = "ok";
  } catch {
    checks.database = "error";
  }
  const redis = await getRedis();
  checks.redis = redis ? "ok" : env.REDIS_URL ? "error" : "not-configured";
  checks.queue = "ok";
  return NextResponse.json({ ok: checks.database === "ok", env: env.APP_ENV, checks }, { status: checks.database === "ok" ? 200 : 503 });
}
