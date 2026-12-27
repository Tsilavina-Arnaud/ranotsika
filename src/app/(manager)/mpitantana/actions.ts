"use server";

import { revalidatePath } from "next/cache";
import { NotificationType, QueueEntrySource, QueueEntryStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getOrCreateTodayQueue, serviceDayStart, ticketCodeFor, refundEntryQuota } from "@/lib/queue";
import { publishQueueEvent } from "@/lib/events";
import { dispatchLatestNotifications } from "@/lib/realtime/notifications";
import { mgPhoneRegex, normalizeMgPhone } from "@/lib/validation";

export type PhysicalState = { error?: string; success?: string };

async function requireManager() {
  const session = await getSession();
  if (!session || session.role !== "MANAGER") throw new Error("Tsy nahazo alalana.");
  return session;
}

async function assertManagerOwns(managerId: string, waterPointId: string) {
  const link = await prisma.waterPointManager.findUnique({
    where: { userId_waterPointId: { userId: managerId, waterPointId } },
  });
  if (!link) throw new Error("Tsy ianao no tompon'andraikitra amin'ity toerana ity.");
}

function revalidateManager(waterPointId?: string) {
  revalidatePath("/mpitantana");
  revalidatePath("/mpitantana/filaharana");
  revalidatePath("/app/famandrihanako");
  if (waterPointId) revalidatePath(`/app/toerana-rano/${waterPointId}`);
}

export async function addPhysicalClientAction(_: PhysicalState, formData: FormData): Promise<PhysicalState> {
  const manager = await requireManager();
  const waterPointId = String(formData.get("waterPointId") || "");
  const physicalName = String(formData.get("physicalName") || "").trim() || "Mpanjifa tonga";
  const physicalPhone = normalizeMgPhone(String(formData.get("physicalPhone") || "").trim()) || null;
  if (physicalPhone && !mgPhoneRegex.test(physicalPhone)) return { error: "Laharan-telefaona tsy mety." };
  const parsed = Number(formData.get("containersCount") || 1);
  if (!Number.isInteger(parsed) || parsed < 1) return { error: "Isan’ny siny tsy mety." };

  await assertManagerOwns(manager.id, waterPointId);
  const point = await prisma.waterPoint.findUnique({ where: { id: waterPointId } });
  if (!point || point.status !== "ACTIVE") return { error: "Tsy misokatra ity toerana rano ity." };
  if (parsed > point.maxContainersPerPerson) return { error: `Mihoatra ny fetra (${point.maxContainersPerPerson} siny).` };

  try {
    const result = await prisma.$transaction(async (tx) => {
      const queue = await getOrCreateTodayQueue(tx, waterPointId);
      if (!queue.isOpen) throw new Error("CLOSED");

      const fresh = await tx.queue.update({
        where: { id: queue.id },
        data: { nextTicketNo: { increment: 1 } },
        select: { nextTicketNo: true, queueDate: true },
      });
      const ticketNumber = fresh.nextTicketNo - 1;
      const ticketCode = await ticketCodeFor(fresh.queueDate, ticketNumber);

      const createdEntry = await tx.queueEntry.create({
        data: {
          queueId: queue.id,
          waterPointId,
          createdById: manager.id,
          source: QueueEntrySource.PHYSICAL,
          ticketNumber,
          ticketCode,
          containersCount: parsed,
          status: QueueEntryStatus.WAITING,
          physicalName,
          physicalPhone,
          arrivedAt: new Date(),
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: manager.id,
          action: "ADD_PHYSICAL_CLIENT",
          entityType: "QueueEntry",
          entityId: createdEntry.id,
          details: { waterPointId, ticketNumber, ticketCode, containersCount: parsed } as never,
        },
      });
      return { ticketCode };
    });
    revalidateManager(waterPointId);
    return { success: `Laharana ${result.ticketCode} voaray.` };
  } catch (error: unknown) {
    if (error instanceof Error && error.message === "CLOSED") return { error: "Mikatona ny filaharana anio." };
    return { error: "Tsy afaka nanampy mpandray." };
  }
}

type StatusAction = {
  status: QueueEntryStatus;
  from: QueueEntryStatus[];
  notification?: NotificationType;
  titleMg?: string;
  messageMg?: string;
  field?: "calledAt" | "confirmedAt" | "serviceStartedAt" | "completedAt" | "absentAt" | "canceledAt";
};

const transitions: Record<string, StatusAction> = {
  CALL: {
    status: QueueEntryStatus.NOTIFIED,
    from: ["WAITING", "APPROACHING"],
    notification: "TICKET_CALLED",
    titleMg: "Antsoina ny laharanao",
    messageMg: "Manatona ny toerana fakana rano izao.",
    field: "calledAt",
  },
  APPROACH: {
    status: QueueEntryStatus.APPROACHING,
    from: ["WAITING", "NOTIFIED", "NOTIFYING"],
    notification: "TURN_APPROACHING",
    titleMg: "Eo akaikin’ny anjarao ianao",
    messageMg: "Miomàna hanatona ny toerana fakana rano.",
  },
  PRESENT: {
    status: QueueEntryStatus.PRESENT,
    from: ["WAITING", "NOTIFIED", "NOTIFYING", "APPROACHING"],
    notification: "COME_NOW",
    titleMg: "Tonga ianao",
    messageMg: "Voamarina ny fahatongavanao.",
    field: "confirmedAt",
  },
  SERVING: {
    status: QueueEntryStatus.SERVING,
    from: ["PRESENT"],
    field: "serviceStartedAt",
  },
  DONE: {
    status: QueueEntryStatus.COMPLETED,
    from: ["SERVING"],
    notification: "TICKET_DONE",
    titleMg: "Vita ny laharanao",
    messageMg: "Vita soa aman-tsara ny fakana rano.",
    field: "completedAt",
  },
  ABSENT: {
    status: QueueEntryStatus.SKIPPED,
    from: ["WAITING", "NOTIFIED", "NOTIFYING", "APPROACHING", "PRESENT"],
    notification: "TICKET_ABSENT",
    titleMg: "Tsy voamarina ny fahatongavanao",
    messageMg: "Nafindra ho tsy tonga ny laharanao.",
    field: "absentAt",
  },
  CANCEL: {
    status: QueueEntryStatus.CANCELLED,
    from: ["WAITING", "NOTIFIED", "NOTIFYING", "APPROACHING", "PRESENT"],
    titleMg: "Nofoanana ny laharanao",
    messageMg: "Nofoanana ny laharanao androany.",
    field: "canceledAt",
  },
};

export async function updateQueueEntryStatusAction(formData: FormData) {
  const manager = await requireManager();
  const entryId = String(formData.get("entryId") || "");
  const action = String(formData.get("action") || "");
  const transition = transitions[action];
  if (!transition) return;

  const entry = await prisma.queueEntry.findUnique({ where: { id: entryId }, include: { waterPoint: true } });
  if (!entry) return;
  await assertManagerOwns(manager.id, entry.waterPointId);

  const now = new Date();
  const startedAt = new Date();
  let refunded = 0;
  let affectedUserIds: string[] = [];
  await prisma.$transaction(async (tx) => {
    const updated = await tx.queueEntry.updateMany({
      where: { id: entryId, status: { in: transition.from } },
      data: {
        status: transition.status,
        ...(transition.field ? { [transition.field]: now } : {}),
      },
    });
    if (updated.count === 0) return;
    if (transition.status === "CANCELLED") refunded = await refundEntryQuota(tx, entry);
    if (entry.userId && transition.notification) {
      await tx.notification.create({
        data: {
          userId: entry.userId,
          type: transition.notification,
          titleMg: transition.titleMg ?? "Fampandrenesana",
          messageMg: `${transition.messageMg ?? ""} ${entry.waterPoint.name} — ${entry.ticketCode}`.trim(),
          metadata: { entryId, ticketCode: entry.ticketCode },
        },
      });
    }
    if (["CANCELLED", "SKIPPED", "ABSENT"].includes(transition.status)) {
      const waiting = await tx.queueEntry.findMany({
        where: {
          queueId: entry.queueId,
          id: { not: entryId },
          userId: { not: null },
          status: { in: [QueueEntryStatus.WAITING, QueueEntryStatus.NOTIFIED, QueueEntryStatus.APPROACHING] },
          ticketNumber: { gt: entry.ticketNumber },
        },
        select: { userId: true },
      });
      const userIds = [...new Set(waiting.map((w) => w.userId!).filter(Boolean))];
      affectedUserIds = userIds;
      if (userIds.length > 0) {
        await tx.notification.createMany({
          data: userIds.map((userId) => ({
            userId,
            type: "QUEUE_POSITION_CHANGED",
            titleMg: "Nandroso ny laharanao",
            messageMg: `Nandroso ny laharanao ao amin’ny ${entry.waterPoint.name}.`,
            metadata: { waterPointId: entry.waterPointId, entryId },
          })),
        });
      }
    }
    await tx.auditLog.create({
      data: {
        actorId: manager.id,
        action: `QUEUE_${action}`,
        entityType: "QueueEntry",
        entityId: entryId,
        details: { from: entry.status, to: transition.status, refunded } as never,
      },
    });
  });
  const targets = [...new Set([...(entry.userId ? [entry.userId] : []), ...affectedUserIds])];
  for (const userId of targets) await dispatchLatestNotifications(userId, startedAt);
  await publishQueueEvent({ type: "QUEUE_UPDATED", waterPointId: entry.waterPointId, payload: { entryId, status: transition.status } });
  revalidateManager(entry.waterPointId);
}

export async function callNextAction(formData: FormData) {
  const manager = await requireManager();
  const waterPointId = String(formData.get("waterPointId") || "");
  await assertManagerOwns(manager.id, waterPointId);
  const queueDate = await serviceDayStart();
  const queue = await prisma.queue.upsert({
    where: { waterPointId_queueDate: { waterPointId, queueDate } },
    create: { waterPointId, queueDate, isOpen: true, nextTicketNo: 1 },
    update: {},
  });

  const next = await prisma.queueEntry.findFirst({
    where: { queueId: queue.id, status: { in: [QueueEntryStatus.WAITING, QueueEntryStatus.APPROACHING] } },
    orderBy: { ticketNumber: "asc" },
  });
  if (!next) return;

  const claimed = await prisma.queueEntry.updateMany({
    where: { id: next.id, status: { in: [QueueEntryStatus.WAITING, QueueEntryStatus.APPROACHING] } },
    data: { status: QueueEntryStatus.NOTIFIED, calledAt: new Date() },
  });
  if (claimed.count === 0) return;

  const startedAt = new Date();
  await prisma.$transaction(async (tx) => {
    if (next.userId) {
      await tx.notification.create({
        data: {
          userId: next.userId,
          type: "TICKET_CALLED",
          titleMg: "Antsoina ny laharanao",
          messageMg: `Laharana ${next.ticketCode}. Manatona ny toerana fakana rano izao.`,
          metadata: { entryId: next.id, ticketCode: next.ticketCode },
        },
      });
    }
    await tx.auditLog.create({
      data: {
        actorId: manager.id,
        action: "QUEUE_CALL",
        entityType: "QueueEntry",
        entityId: next.id,
        details: { ticketCode: next.ticketCode } as never,
      },
    });
  });
  if (next.userId) await dispatchLatestNotifications(next.userId, startedAt);
  await publishQueueEvent({ type: "TICKET_CALLED", waterPointId, payload: { entryId: next.id, ticketCode: next.ticketCode } });
  revalidateManager(waterPointId);
}

export async function toggleQueueOpenAction(formData: FormData) {
  const manager = await requireManager();
  const waterPointId = String(formData.get("waterPointId") || "");
  const open = String(formData.get("open") || "") === "true";
  await assertManagerOwns(manager.id, waterPointId);
  const queueDate = await serviceDayStart();
  const queue = await prisma.queue.upsert({
    where: { waterPointId_queueDate: { waterPointId, queueDate } },
    create: { waterPointId, queueDate, isOpen: open, nextTicketNo: 1 },
    update: { isOpen: open },
  });
  const startedAt = new Date();
  if (!open) {
    const active = await prisma.queueEntry.findMany({
      where: { queueId: queue.id, userId: { not: null }, status: { in: [QueueEntryStatus.WAITING, QueueEntryStatus.NOTIFIED, QueueEntryStatus.NOTIFYING, QueueEntryStatus.APPROACHING, QueueEntryStatus.PRESENT] } },
      select: { userId: true },
      distinct: ["userId"],
    });
    const userIds = active.map((a) => a.userId!).filter(Boolean);
    if (userIds.length > 0) {
      const wp = await prisma.waterPoint.findUnique({ where: { id: waterPointId }, select: { name: true } });
      await prisma.notification.createMany({
        data: userIds.map((userId) => ({
          userId,
          type: "WATER_POINT_CLOSED",
          titleMg: "Filaharana mikatona",
          messageMg: `Mikatona ny filaharana ao amin’ny ${wp?.name ?? "toerana fakana rano"}.`,
          metadata: { waterPointId, queueId: queue.id },
        })),
      });
      for (const userId of userIds) await dispatchLatestNotifications(userId, startedAt);
    }
  }
  await prisma.auditLog.create({
    data: {
      actorId: manager.id,
      action: open ? "QUEUE_OPEN" : "QUEUE_CLOSE",
      entityType: "Queue",
      entityId: queue.id,
      details: { waterPointId, isOpen: open } as never,
    },
  });
  await publishQueueEvent({ type: open ? "QUEUE_UPDATED" : "WATER_POINT_CLOSED", waterPointId, payload: { open } });
  revalidateManager(waterPointId);
}
