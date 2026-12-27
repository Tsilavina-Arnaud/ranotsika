import { NotificationChannel, NotificationType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { dispatchNotification } from "@/lib/realtime/notifications";
import { providers } from "./providers";

export type EnqueueNotification = {
  userId: string;
  type: NotificationType;
  titleMg: string;
  messageMg: string;
  metadata?: unknown;
  channels?: NotificationChannel[];
  target?: string;
  eventType?: string;
};

export async function enqueueNotification(tx: Prisma.TransactionClient, input: EnqueueNotification) {
  const notification = await tx.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      titleMg: input.titleMg,
      messageMg: input.messageMg,
      metadata: (input.metadata ?? undefined) as never,
    },
  });

  const channels = input.channels ?? ["INTERNAL"];
  for (const channel of channels) {
    await tx.notificationOutbox.create({
      data: {
        notificationId: notification.id,
        userId: input.userId,
        channel,
        eventType: input.eventType ?? input.type,
        payload: {
          titleMg: input.titleMg,
          messageMg: input.messageMg,
          metadata: input.metadata ?? null,
          target: input.target ?? null,
        } as never,
      },
    });
  }
  return notification;
}

export async function processOutboxBatch(limit = 20) {
  const now = new Date();
  const jobs = await prisma.notificationOutbox.findMany({
    where: { status: { in: ["PENDING", "FAILED"] }, nextAttemptAt: { lte: now } },
    orderBy: { nextAttemptAt: "asc" },
    take: limit,
  });

  const results = [];
  for (const job of jobs) {
    const claimed = await prisma.notificationOutbox.updateMany({
      where: { id: job.id, status: { in: ["PENDING", "FAILED"] }, nextAttemptAt: { lte: now } },
      data: { status: "PROCESSING" },
    });
    if (claimed.count === 0) continue;

    const payload = job.payload as { titleMg?: string; messageMg?: string; target?: string; metadata?: unknown; otp?: boolean };
    const target = payload.target || (await prisma.user.findUnique({ where: { id: job.userId ?? "" }, select: { phone: true } }))?.phone || "";
    const provider = providers[job.channel];
    let result;
    try {
      result = await provider.send(target, `${payload.titleMg ?? ""}\n${payload.messageMg ?? ""}`.trim(), payload.metadata);
    } catch (error) {
      result = { ok: false, error: error instanceof Error ? error.message : "unknown error" };
    }

    const storedPayload = payload.otp
      ? { ...payload, messageMg: (payload.messageMg ?? "").replace(/Ny kaody:\s*\d{6}/, "Kaody voaforona"), otp: undefined }
      : payload;

    await prisma.$transaction(async (tx) => {
      await tx.notificationLog.create({
        data: {
          outboxId: job.id,
          channel: job.channel,
          provider: job.channel === "INTERNAL" ? "internal" : `mock-${job.channel.toLowerCase()}`,
          status: result.ok ? "SENT" : "FAILED",
          target: target || null,
          response: result.ok ? { messageId: result.messageId ?? null } as never : undefined,
          error: result.error ?? null,
        },
      });

      if (result.ok) {
        await tx.notificationOutbox.update({
          where: { id: job.id },
          data: { status: "SENT", processedAt: new Date(), lastError: null, payload: storedPayload as never },
        });
      } else {
        const attempts = job.attempts + 1;
        const dead = attempts >= job.maxAttempts;
        const backoffMs = Math.min(60_000, 1000 * 2 ** attempts);
        await tx.notificationOutbox.update({
          where: { id: job.id },
          data: {
            status: dead ? "DEAD" : "FAILED",
            attempts,
            lastError: result.error ?? "delivery failed",
            nextAttemptAt: new Date(Date.now() + backoffMs),
            payload: storedPayload as never,
          },
        });
      }
    });

    if (result.ok && job.channel === "INTERNAL" && job.notificationId) {
      const notification = await prisma.notification.findUnique({ where: { id: job.notificationId } });
      if (notification) await dispatchNotification(notification);
    }

    results.push({ id: job.id, ok: result.ok });
  }
  return results;
}
