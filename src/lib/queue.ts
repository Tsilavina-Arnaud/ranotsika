import type { Prisma } from "@prisma/client";
import { QueueEntryStatus } from "@prisma/client";
import { serviceDayStart, serviceDateKey } from "@/lib/format";

type TxClient = Prisma.TransactionClient;

export { serviceDayStart };

export async function ticketCodeFor(dayStart: Date, n: number) {
  const day = await serviceDateKey(dayStart);
  return `${day.replace(/-/g, "")}-${String(n).padStart(3, "0")}`;
}

export async function getOrCreateTodayQueue(tx: TxClient, waterPointId: string) {
  const queueDate = await serviceDayStart();
  return tx.queue.upsert({
    where: { waterPointId_queueDate: { waterPointId, queueDate } },
    create: { waterPointId, queueDate, isOpen: true, nextTicketNo: 1 },
    update: {},
  });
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
