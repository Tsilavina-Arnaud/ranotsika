import { NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canViewQueue } from "@/lib/authz";
import { getRedis, hasRedis } from "@/lib/redis";
import { queueChannel, decrementSseConnections, incrementSseConnections, type QueueEvent } from "@/lib/events";
import { serviceDayStart } from "@/lib/format";
import { ACTIVE_ENTRY_STATUSES } from "@/lib/queue";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });

  const waterPointId = request.nextUrl.searchParams.get("waterPointId");
  if (!waterPointId) return new Response("waterPointId required", { status: 400 });

  const [managedCount, activeEntryCount] = await Promise.all([
    session.role === "MANAGER" ? prisma.waterPointManager.count({ where: { userId: session.id, waterPointId, waterPoint: { deletedAt: null } } }) : 0,
    session.role === "USER" ? prisma.queueEntry.count({ where: { userId: session.id, waterPointId, status: { in: ACTIVE_ENTRY_STATUSES } } }) : 0,
  ]);
  if (!canViewQueue(session, waterPointId, managedCount, activeEntryCount)) return new Response("Forbidden", { status: 403 });

  const encoder = new TextEncoder();
  const queueDate = await serviceDayStart();
  const initial = await prisma.queue.findUnique({ where: { waterPointId_queueDate: { waterPointId, queueDate } }, include: { entries: { where: { status: { in: ["WAITING", "NOTIFIED", "NOTIFYING", "APPROACHING", "PRESENT", "SERVING"] } }, orderBy: { ticketNumber: "asc" }, select: { ticketCode: true, ticketNumber: true, status: true } } } });

  let cleanup = () => {};
  let cleaned = false;
  const stream = new ReadableStream({
    async start(controller) {
      incrementSseConnections();
      controller.enqueue(encoder.encode(`event: QUEUE_UPDATED\ndata: ${JSON.stringify({ type: "QUEUE_UPDATED", waterPointId, payload: { queueOpen: initial?.isOpen ?? true, entries: initial?.entries ?? [] }, at: Date.now() })}\n\n`));

      const heartbeat = setInterval(() => {
        try { controller.enqueue(encoder.encode(`: heartbeat\n\n`)); } catch { clearInterval(heartbeat); }
      }, 20_000);

      const client = hasRedis() ? await getRedis() : null;
      let subscriber: typeof client = null;
      if (client) {
        subscriber = client.duplicate();
        await subscriber.connect().catch(() => { subscriber = null; });
        if (subscriber) {
          await subscriber.subscribe(queueChannel(waterPointId), (message) => {
            try { controller.enqueue(encoder.encode(`event: ${(JSON.parse(message) as QueueEvent).type}\ndata: ${message}\n\n`)); } catch {}
          });
        }
      }

      cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        decrementSseConnections();
        clearInterval(heartbeat);
        if (subscriber) subscriber.disconnect().catch(() => undefined);
        try { controller.close(); } catch {}
      };
      request.signal.addEventListener("abort", cleanup);
    },
    cancel() { cleanup(); },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    },
  });
}
