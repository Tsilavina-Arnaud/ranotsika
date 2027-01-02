import type { Prisma } from "@prisma/client";
import { QueueEntryStatus } from "@prisma/client";
import { serviceDayStart, serviceDateKey } from "@/lib/format";

type TxClient = Prisma.TransactionClient;

export { serviceDayStart };

export async function ticketCodeFor(dayStart: Date, n: number) {
  const day = await serviceDateKey(dayStart);
  return `${day.replace(/-/g, "")}-${String(n).padStart(3, "0")}`;
}

export async function getOrCreateQueueForDate(tx: TxClient, waterPointId: string, queueDate: Date) {
  return tx.queue.upsert({
    where: { waterPointId_queueDate: { waterPointId, queueDate } },
    create: { waterPointId, queueDate, isOpen: true, nextTicketNo: 1 },
    update: {},
  });
}

export async function getOrCreateTodayQueue(tx: TxClient, waterPointId: string) {
  return getOrCreateQueueForDate(tx, waterPointId, await serviceDayStart());
}

export const ACTIVE_ENTRY_STATUSES: QueueEntryStatus[] = [
  "WAITING",
  "NOTIFIED",
  "NOTIFYING",
  "APPROACHING",
  "PRESENT",
  "SERVING",
];

export const TERMINAL_ENTRY_STATUSES: QueueEntryStatus[] = [
  "COMPLETED",
  "SKIPPED",
  "CANCELLED",
  "DONE",
  "ABSENT",
  "CANCELED",
];

export function isActiveStatus(status: string) {
  return ACTIVE_ENTRY_STATUSES.includes(status as QueueEntryStatus);
}

export async function refundEntryQuota(tx: TxClient, entry: { id: string; userId: string | null; subscriptionId: string | null; status: string }) {
  if (!entry.userId || !entry.subscriptionId) return 0;
  const result = await tx.subscription.updateMany({
    where: { id: entry.subscriptionId, status: "ACTIVE", remainingReservations: { gt: 0 } },
    data: { remainingReservations: { increment: 1 } },
  });
  return result.count;
}

export const TRANSITION_SOURCE_STATUSES = {
  CALL: ["WAITING", "APPROACHING"],
  APPROACH: ["WAITING", "NOTIFIED", "NOTIFYING"],
  PRESENT: ["WAITING", "NOTIFIED", "NOTIFYING", "APPROACHING"],
  SERVING: ["PRESENT"],
  DONE: ["SERVING"],
  ABSENT: ["WAITING", "NOTIFIED", "NOTIFYING", "APPROACHING", "PRESENT"],
  CANCEL: ["WAITING", "NOTIFIED", "NOTIFYING", "APPROACHING", "PRESENT"],
} as const;

export type QueueAction = keyof typeof TRANSITION_SOURCE_STATUSES;
