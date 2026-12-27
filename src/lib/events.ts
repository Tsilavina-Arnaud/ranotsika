import { redisCommand } from "@/lib/redis";
import { publishRealtimeEvent } from "@/lib/realtime/publish";
import { waterPointRoom } from "@/lib/realtime/rooms";

const globalForSse = globalThis as unknown as { sseConnections?: number };

export function getSseConnectionCount() {
  return globalForSse.sseConnections ?? 0;
}

export function incrementSseConnections() {
  globalForSse.sseConnections = (globalForSse.sseConnections ?? 0) + 1;
}

export function decrementSseConnections() {
  globalForSse.sseConnections = Math.max(0, (globalForSse.sseConnections ?? 0) - 1);
}

export type QueueEvent = {
  type: "QUEUE_UPDATED" | "TICKET_CALLED" | "TICKET_SERVING" | "TICKET_COMPLETED" | "TICKET_CANCELLED" | "WATER_POINT_CLOSED";
  waterPointId: string;
  payload?: unknown;
  at: number;
};

export function queueChannel(waterPointId: string) {
  return `ranotsika:queue:${waterPointId}`;
}

export async function publishQueueEvent(event: Omit<QueueEvent, "at">) {
  const full: QueueEvent = { ...event, at: Date.now() };
  await redisCommand((client) => client.publish(queueChannel(event.waterPointId), JSON.stringify(full)));
  await publishRealtimeEvent({
    event: "queue:updated",
    room: waterPointRoom(event.waterPointId),
    data: { waterPointId: event.waterPointId, type: event.type, payload: event.payload, at: full.at },
  });
  return full;
}
