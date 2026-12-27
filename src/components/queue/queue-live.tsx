"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function QueueLive({ waterPointId }: { waterPointId: string }) {
  const router = useRouter();
  const [connected, setConnected] = useState(false);
  const retry = useRef(0);

  useEffect(() => {
    let source: EventSource | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const connect = () => {
      if (cancelled) return;
      source = new EventSource(`/api/events?waterPointId=${encodeURIComponent(waterPointId)}`);
      source.onopen = () => {
        retry.current = 0;
        setConnected(true);
      };
      const refresh = () => router.refresh();
      ["QUEUE_UPDATED", "TICKET_CALLED", "TICKET_SERVING", "TICKET_COMPLETED", "TICKET_CANCELLED", "WATER_POINT_CLOSED"].forEach((event) => source?.addEventListener(event, refresh));
      source.onerror = () => {
        setConnected(false);
        source?.close();
        const delay = Math.min(15_000, 1000 * 2 ** retry.current);
        retry.current += 1;
        timer = setTimeout(connect, delay);
      };
    };

    connect();
    return () => {
      cancelled = true;
      source?.close();
      if (timer) clearTimeout(timer);
    };
  }, [waterPointId, router]);

  return <span className="inline-flex items-center gap-1.5 text-xs text-muted"><span className={`h-2 w-2 rounded-full ${connected ? "animate-pulse-soft bg-emerald-500" : "bg-amber-500"}`} />{connected ? "Mivantana" : "Mifandray..."}</span>;
}
