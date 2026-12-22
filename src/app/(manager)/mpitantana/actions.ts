"use server";

import { revalidatePath } from "next/cache";
import { NotificationType, QueueEntrySource, QueueEntryStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getOrCreateTodayQueue, serviceDayStart, ticketCodeFor } from "@/lib/queue";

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
  const physicalPhone = String(formData.get("physicalPhone") || "").trim() || null;
  const parsed = Number(formData.get("containersCount") || 1);
  if (!Number.isInteger(parsed) || parsed < 1) return { error: "Isan&apos;ny siny tsy mety." };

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

      await tx.queueEntry.create({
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
          entityId: queue.id,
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
  notification?: NotificationType;
  titleMg?: string;
  messageMg?: string;
  field?: "calledAt" | "confirmedAt" | "serviceStartedAt" | "completedAt" | "absentAt" | "canceledAt";
};

const transitions: Record<string, StatusAction> = {
  CALL: {
    status: QueueEntryStatus.NOTIFIED,
    notification: "TICKET_CALLED",
    titleMg: "Antsoina ny laharanao",
    messageMg: "Manatona ny toerana fakana rano izao.",
    field: "calledAt",
  },
  APPROACH: {
    status: QueueEntryStatus.APPROACHING,
    notification: "TURN_APPROACHING",
    titleMg: "Eo akaikin&apos;ny anjarao ianao",
    messageMg: "Miomàna hanatona ny toerana fakana rano.",
  },
  PRESENT: {
    status: QueueEntryStatus.PRESENT,
    notification: "COME_NOW",
    titleMg: "Tonga ianao",
    messageMg: "Voamarina ny fahatongavanao.",
    field: "confirmedAt",
  },
  SERVING: {
    status: QueueEntryStatus.SERVING,
    field: "serviceStartedAt",
  },
  DONE: {
    status: QueueEntryStatus.COMPLETED,
    notification: "TICKET_DONE",
    titleMg: "Vita ny laharanao",
    messageMg: "Vita soa aman-tsara ny fakana rano.",
    field: "completedAt",
  },
  ABSENT: {
    status: QueueEntryStatus.SKIPPED,
    notification: "TICKET_ABSENT",
    titleMg: "Tsy voamarina ny fahatongavanao",
    messageMg: "Nafindra ho tsy tonga ny laharanao.",
    field: "absentAt",
  },
  CANCEL: {
    status: QueueEntryStatus.CANCELLED,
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
  await prisma.$transaction(async (tx) => {
    await tx.queueEntry.update({
      where: { id: entryId },
      data: {
        status: transition.status,
        ...(transition.field ? { [transition.field]: now } : {}),
      },
    });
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
    await tx.auditLog.create({
      data: {
        actorId: manager.id,
        action: `QUEUE_${action}`,
        entityType: "QueueEntry",
        entityId: entryId,
        details: { from: entry.status, to: transition.status } as never,
      },
    });
  });

  revalidateManager(entry.waterPointId);
}

export async function callNextAction(formData: FormData) {
  const manager = await requireManager();
  const waterPointId = String(formData.get("waterPointId") || "");
  await assertManagerOwns(manager.id, waterPointId);
  const queueDate = await serviceDayStart();
  const queue = await prisma.queue.findUnique({ where: { waterPointId_queueDate: { waterPointId, queueDate } } });
  if (!queue) return;

  const next = await prisma.queueEntry.findFirst({
    where: { queueId: queue.id, status: { in: [QueueEntryStatus.WAITING, QueueEntryStatus.APPROACHING] } },
    orderBy: { ticketNumber: "asc" },
  });
  if (!next) return;

  await prisma.$transaction(async (tx) => {
    await tx.queueEntry.update({
      where: { id: next.id },
      data: { status: QueueEntryStatus.NOTIFIED, calledAt: new Date() },
    });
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
  });
  revalidateManager(waterPointId);
}

export async function toggleQueueOpenAction(formData: FormData) {
  const manager = await requireManager();
  const waterPointId = String(formData.get("waterPointId") || "");
  const open = String(formData.get("open") || "") === "true";
  await assertManagerOwns(manager.id, waterPointId);
  const queueDate = await serviceDayStart();
  const queue = await prisma.queue.findUnique({ where: { waterPointId_queueDate: { waterPointId, queueDate } } });
  if (queue) await prisma.queue.update({ where: { id: queue.id }, data: { isOpen: open } });
  revalidateManager(waterPointId);
}
