import { Prisma, QueueEntryStatus, SubscriptionStatus } from "@prisma/client";
import { prisma } from "./prisma";
import { ensureActiveSubscription } from "./subscriptions";
import { dispatchLatestNotifications } from "./realtime/notifications";
import { serviceDayStart } from "./format";

/** Idempotent daily close: expire non-terminal entries of past days and return their quota. */
export async function closePastQueues(now: Date = new Date()) {
  const todayStart = await serviceDayStart(now);

  const pastQueues = await prisma.queue.findMany({
    where: { queueDate: { lt: todayStart } },
    select: { id: true, waterPointId: true },
  });

  let expired = 0;
  let refunded = 0;
  for (const queue of pastQueues) {
    const startedAt = new Date();
    const notifiedUsers = new Set<string>();
    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const entries = await tx.queueEntry.findMany({
        where: {
          queueId: queue.id,
          status: { in: ["WAITING", "NOTIFIED", "NOTIFYING", "APPROACHING", "PRESENT", "SERVING"] },
        },
        select: { id: true, userId: true, subscriptionId: true, status: true },
      });
      let count = 0;
      let refund = 0;
      for (const entry of entries) {
        const updated = await tx.queueEntry.updateMany({
          where: { id: entry.id, status: { in: ["WAITING", "NOTIFIED", "NOTIFYING", "APPROACHING", "PRESENT", "SERVING"] } },
          data: { status: QueueEntryStatus.CANCELLED, canceledAt: new Date() },
        });
        if (updated.count === 0) continue;
        count += 1;
        if (entry.subscriptionId) {
          const res = await tx.subscription.updateMany({
            where: { id: entry.subscriptionId, status: SubscriptionStatus.ACTIVE, remainingReservations: { gt: 0 } },
            data: { remainingReservations: { increment: 1 } },
          });
          refund += res.count;
        }
        if (entry.userId) {
          notifiedUsers.add(entry.userId);
          await tx.notification.create({
            data: {
              userId: entry.userId,
              type: "SYSTEM",
              titleMg: "Laharana no najanona",
              messageMg: "Ny laharanao ao amin'ny andro lasa dia novoa sy no tsy azo hampiasaina intsony.",
              metadata: { entryId: entry.id },
            },
          });
        }
      }
      return { count, refund };
    });
    for (const userId of notifiedUsers) await dispatchLatestNotifications(userId, startedAt);
    expired += result.count;
    refunded += result.refund;
  }

  return { queues: pastQueues.length, expired, refunded };
}

/** Auto-renew free plans and expire paid subscriptions whose period ended. */
export async function renewAndExpireSubscriptions(now: Date = new Date()) {
  const freePlans = await prisma.subscriptionPlan.findMany({ where: { code: "FREE", isActive: true } });
  const freeIds = freePlans.map((p) => p.id);

  const endedFree = await prisma.subscription.findMany({
    where: { planId: { in: freeIds }, endsAt: { lte: now } },
    select: { userId: true },
    orderBy: { createdAt: "desc" },
  });

  let renewed = 0;
  const handled = new Set<string>();
  for (const { userId } of endedFree) {
    if (handled.has(userId)) continue;
    handled.add(userId);
    const startedAt = new Date();
    const created = await ensureActiveSubscription(userId);
    if (!created || created.plan.code !== "FREE") continue;
    await prisma.notification.create({
      data: {
        userId,
        type: "SYSTEM",
        titleMg: "Famandrihana voaforona",
        messageMg: "Ny famandrihana maimaim-poana dia voaforona ho an'ny volana vaovao.",
        metadata: { subscriptionId: created.id, renewed: true },
      },
    });
    await dispatchLatestNotifications(userId, startedAt);
    renewed += 1;
  }

  const expired = await prisma.subscription.updateMany({
    where: {
      status: SubscriptionStatus.ACTIVE,
      endsAt: { lt: now },
      planId: { notIn: freeIds.length ? freeIds : ["NONE"] },
    },
    data: { status: SubscriptionStatus.EXPIRED },
  });

  return { expired: expired.count, renewed };
}