import { redisCommand } from "@/lib/redis";
import { log } from "@/lib/logger";
import { REALTIME_CHANNEL, type OutboundRealtimeEvent } from "./rooms";

type LocalEmitter = { to: (room: string | string[]) => { emit: (event: string, data: unknown) => boolean } };
const globalForRealtime = globalThis as unknown as { ranotsikaIo?: LocalEmitter };

export function setLocalRealtimeEmitter(emitter: LocalEmitter | undefined) {
  globalForRealtime.ranotsikaIo = emitter;
}

export async function publishRealtimeEvent<K extends import("./rooms").RealtimeEventName>(
  event: OutboundRealtimeEvent<K>,
) {
  const payload = JSON.stringify(event);
  const published = await redisCommand((client) => client.publish(REALTIME_CHANNEL, payload));
  if (published === null) {
    const io = globalForRealtime.ranotsikaIo;
    if (io) {
      const rooms = Array.isArray(event.room) ? event.room : [event.room];
      for (const room of rooms) io.to(room).emit(event.event, event.data);
    } else {
      log("warn", "realtime_event_dropped", { event: event.event, roomCount: Array.isArray(event.room) ? event.room.length : 1 });
    }
  }
  return published !== null;
}
