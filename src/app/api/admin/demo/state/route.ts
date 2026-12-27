import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { assertSimulationAllowed, env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { hasRedis } from "@/lib/redis";
import { getSseConnectionCount } from "@/lib/events";

export async function GET() {
  try {
    assertSimulationAllowed();
  } catch {
    return NextResponse.json({ error: "Simulation disabled" }, { status: 404 });
  }
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Tsy nahazo alalana." }, { status: 403 });

  const [pendingPayments, webhookEvents, outbox, failedOutbox, logs, recentPayments] = await Promise.all([
    prisma.payment.count({ where: { status: "PENDING" } }),
    prisma.paymentWebhookEvent.findMany({ orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.notificationOutbox.count(),
    prisma.notificationOutbox.count({ where: { status: { in: ["FAILED", "DEAD"] } } }),
    prisma.notificationLog.findMany({ orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.payment.findMany({ orderBy: { createdAt: "desc" }, take: 30, select: { id: true, reference: true, amountAriary: true, method: true, status: true, createdAt: true } }),
  ]);

  return NextResponse.json({
    data: {
      mode: env.APP_ENV,
      redis: hasRedis() ? "configured" : "memory-fallback",
      payments: { pending: pendingPayments, recent: recentPayments },
      webhookEvents,
      notifications: { outbox, failedOutbox, logs },
      sseConnections: getSseConnectionCount(),
    },
  });
}
