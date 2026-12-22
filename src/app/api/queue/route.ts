import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { serviceDayStart } from "@/lib/format";
import { ACTIVE_ENTRY_STATUSES } from "@/lib/queue";

export async function GET(request: NextRequest) {
  const waterPointId = request.nextUrl.searchParams.get("waterPointId") || "";
  if (!waterPointId) return NextResponse.json({ error: "Ilaina ny waterPointId." }, { status: 400 });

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
