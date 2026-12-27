import { NextRequest, NextResponse } from "next/server";
import { env } from "@/lib/env";
import { processOutboxBatch } from "@/lib/notifications/outbox";
import { closePastQueues, renewAndExpireSubscriptions } from "@/lib/subscriptions-maintenance";

export async function POST(request: NextRequest) {
  const secret = request.headers.get("x-worker-secret");
  if (!env.WORKER_SECRET || secret !== env.WORKER_SECRET) {
    return NextResponse.json({ error: "Tsy nahazo alalana." }, { status: 401 });
  }
  const maintenance = await Promise.all([closePastQueues(), renewAndExpireSubscriptions()]);
  const result = await processOutboxBatch(50);
  return NextResponse.json({ processed: result.length, results: result, maintenance });
}
