"use server";

import { revalidatePath } from "next/cache";
import { Prisma, QueueEntrySource, QueueEntryStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getOrCreateTodayQueue, ACTIVE_ENTRY_STATUSES, ticketCodeFor } from "@/lib/queue";

export type ReservationState = { error?: string; success?: string; ticketCode?: string };

const userPaths = [
  "/app",
  "/app/famandrihanako",
  "/app/famandrihana-vaovao",
  "/app/toerana-fakana-rano",
];

function revalidateUser(waterPointId?: string) {
  userPaths.forEach((path) => revalidatePath(path));
  if (waterPointId) revalidatePath(`/app/toerana-rano/${waterPointId}`);
}

export async function reserveTicketAction(_: ReservationState, formData: FormData): Promise<ReservationState> {
  const session = await getSession();
  if (!session || session.role !== "USER") return { error: "Tsy nahazo alalana." };

  const waterPointId = String(formData.get("waterPointId") || "");
  const parsed = Number(formData.get("containersCount") || 1);
  const containersCount = Number.isInteger(parsed) ? parsed : 0;
  if (containersCount < 1) return { error: "Ampidiro ny isan&apos;ny siny." };

  const wp = await prisma.waterPoint.findUnique({ where: { id: waterPointId } });
  if (!wp || wp.status !== "ACTIVE") return { error: "Tsy misy na tsy misokatra ity toerana rano ity." };
  if (containersCount > wp.maxContainersPerPerson) return { error: `Mihoatra ny fetra (${wp.maxContainersPerPerson} siny).` };

  try {
    const result = await prisma.$transaction(async (tx) => {
      const sub = await tx.subscription.findFirst({
        where: { userId: session.id, status: "ACTIVE", endsAt: { gte: new Date() } },
        include: { plan: true },
        orderBy: { createdAt: "desc" },
      });
      if (!sub) throw new Error("NO_SUB");
      if (sub.remainingReservations !== null && sub.remainingReservations <= 0) throw new Error("NO_QUOTA");

      const existingActive = await tx.queueEntry.findFirst({
        where: { userId: session.id, status: { in: ACTIVE_ENTRY_STATUSES } },
      });
      if (existingActive) throw new Error("HAS_ACTIVE");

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
          userId: session.id,
          source: QueueEntrySource.DIGITAL,
          ticketNumber,
          ticketCode,
          containersCount,
          status: QueueEntryStatus.WAITING,
        },
      });

      if (sub.remainingReservations !== null) {
        await tx.subscription.update({
          where: { id: sub.id },
          data: { remainingReservations: { decrement: 1 } },
        });
      }

      await tx.notification.create({
        data: {
          userId: session.id,
          type: "RESERVATION_CONFIRMED",
          titleMg: "Voaray ny famandrihanao",
          messageMg: `Laharana ${ticketCode} ao amin&apos;ny ${wp.name}.`,
          metadata: { waterPointId, ticketCode },
        },
      });
      return { ticketCode };
    });

    revalidateUser(waterPointId);
    return { success: "Voaray! Asehoy eo amin&apos;ny toerana fakana rano ny laharanao.", ticketCode: result.ticketCode };
  } catch (error: unknown) {
    const map: Record<string, string> = {
      NO_SUB: "Tsy manana famandrihana mavitrika ianao. Misafidiana drafitra.",
      NO_QUOTA: "Efa lany ny famandrihanao amin&apos;ity volana ity.",
      HAS_ACTIVE: "Efa manana laharana mavitrika ianao. Tokana ihany isaky ny fotoana.",
      CLOSED: "Mikatona ny filaharana amin&apos;ity toerana ity anio.",
    };
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "Efa manana laharana mavitrika ianao. Tokana ihany isaky ny fotoana." };
    }
    const key = error instanceof Error ? error.message : "";
    return { error: map[key] || "Tsy afaka namandrika toerana." };
  }
}

export async function cancelMyTicketAction(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== "USER") return;

  const entryId = String(formData.get("entryId") || "");
  const entry = await prisma.queueEntry.findUnique({ where: { id: entryId } });
  if (!entry || entry.userId !== session.id) return;
  if (!ACTIVE_ENTRY_STATUSES.includes(entry.status)) return;

  await prisma.$transaction(async (tx) => {
    await tx.queueEntry.update({
      where: { id: entryId },
      data: { status: QueueEntryStatus.CANCELLED, canceledAt: new Date() },
    });

    if (entry.status === QueueEntryStatus.WAITING || entry.status === QueueEntryStatus.NOTIFYING || entry.status === QueueEntryStatus.APPROACHING) {
      const sub = await tx.subscription.findFirst({
        where: { userId: session.id, status: "ACTIVE", endsAt: { gte: new Date() } },
        orderBy: { createdAt: "desc" },
      });
      if (sub && sub.remainingReservations !== null) {
        await tx.subscription.update({
          where: { id: sub.id },
          data: { remainingReservations: { increment: 1 } },
        });
      }
    }

    await tx.notification.create({
      data: {
        userId: session.id,
        type: "SYSTEM",
        titleMg: "Nofoanana ny laharanao",
        messageMg: `Nofoanana ny laharana ${entry.ticketCode}.`,
        metadata: { entryId },
      },
    });
  });

  revalidateUser(entry.waterPointId);
}

export async function markNotificationsReadAction() {
  const session = await getSession();
  if (!session || session.role !== "USER") return;
  await prisma.notification.updateMany({ where: { userId: session.id, isRead: false }, data: { isRead: true } });
  revalidatePath("/app/fampandrenesana");
}
