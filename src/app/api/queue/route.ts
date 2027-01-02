import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serviceDayStart } from "@/lib/format";
import { ACTIVE_ENTRY_STATUSES } from "@/lib/queue";
import { canViewQueue } from "@/lib/authz";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Tsy nahazo alalana." }, { status: 401 });

  const waterPointId = request.nextUrl.searchParams.get("waterPointId") || "";
  if (!waterPointId) return NextResponse.json({ error: "Ilaina ny waterPointId." }, { status: 400 });

  const [managedCount, activeEntryCount] = await Promise.all([
    session.role === "MANAGER" ? prisma.waterPointManager.count({ where: { userId: session.id, waterPointId, waterPoint: { deletedAt: null } } }) : 0,
    session.role === "USER" ? prisma.queueEntry.count({ where: { userId: session.id, waterPointId, status: { in: ACTIVE_ENTRY_STATUSES } } }) : 0,
  ]);
  if (!canViewQueue(session, waterPointId, managedCount, activeEntryCount)) {
    return NextResponse.json({ error: "Tsy nahazo alalana hijery ity filaharana ity." }, { status: 403 });
  }

  const queueDate = await serviceDayStart();
  const queue = await prisma.queue.findUnique({ where: { waterPointId_queueDate: { waterPointId, queueDate } } });
  const entries = queue
    ? await prisma.queueEntry.findMany({
        where: { queueId: queue.id, status: { in: ACTIVE_ENTRY_STATUSES } },
        orderBy: { ticketNumber: "asc" },
        select: { ticketCode: true, ticketNumber: true, status: true, containersCount: true, createdAt: true },
      })
    : [];

  return NextResponse.json({
    data: {
      waterPointId,
      queueOpen: queue?.isOpen ?? true,
      nextTicketNo: queue?.nextTicketNo ?? 1,
      waiting: entries.length,
      entries,
    },
  });
}
