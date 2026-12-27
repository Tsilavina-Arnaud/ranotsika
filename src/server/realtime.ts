import type { Server as HttpServer } from "node:http";
import { createAdapter } from "@socket.io/redis-adapter";
import { createClient } from "redis";
import { Server } from "socket.io";
import { jwtVerify } from "jose";
import { env } from "@/lib/env";
import { cookieName, validateSessionToken } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { log } from "@/lib/logger";
import { canAccessConversation } from "@/lib/realtime/authz";
import { markConversationDelivered } from "@/lib/realtime/messaging";
import { dispatchUnreadCounts } from "@/lib/realtime/notifications";
import { getPresenceMap, markUserOffline, markUserOnline } from "@/lib/realtime/presence";
import { publishRealtimeEvent, setLocalRealtimeEmitter } from "@/lib/realtime/publish";
import {
  REALTIME_CHANNEL,
  adminsRoom,
  baseRoomsForSession,
  conversationRoom,
  userRoom,
  type OutboundRealtimeEvent,
} from "@/lib/realtime/rooms";

type RealtimeSession = {
  id: string;
  role: "SUPER_ADMIN" | "MANAGER" | "USER";
  fullName: string;
  phone: string;
};

type Ack = (response: { ok: boolean; error?: string }) => void;

function parseCookieHeader(header = "") {
  const cookies: Record<string, string> = {};
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    const name = part.slice(0, index).trim();
    if (!name) continue;
    cookies[name] = decodeURIComponent(part.slice(index + 1).trim());
  }
  return cookies;
}

async function partnerPresenceRooms(userId: string) {
  const participations = await prisma.conversationParticipant.findMany({
    where: { userId },
    select: { conversationId: true },
    take: 200,
  });
  if (participations.length === 0) return [adminsRoom()];
  const partners = await prisma.conversationParticipant.findMany({
    where: { conversationId: { in: participations.map((p) => p.conversationId) } },
    select: { userId: true },
    distinct: ["userId"],
  });
  return [...new Set([...partners.map((p) => userRoom(p.userId)), adminsRoom()])];
}

async function broadcastPresence(userId: string, online: boolean, lastSeenAt: string | null) {
  const rooms = await partnerPresenceRooms(userId);
  await publishRealtimeEvent({
    event: "presence:update",
    room: rooms,
    data: { userId, online, lastSeenAt },
  });
}

export async function attachRealtime(httpServer: HttpServer) {
  const corsOrigin = env.REALTIME_CORS_ORIGIN
    ? env.REALTIME_CORS_ORIGIN.split(",").map((v) => v.trim()).filter(Boolean)
    : true;

  const io = new Server(httpServer, {
    path: "/socket.io",
    cors: { origin: corsOrigin, credentials: true },
    pingInterval: 20_000,
    pingTimeout: 20_000,
    maxHttpBufferSize: 64 * 1024,
  });

  const secret = new TextEncoder().encode(env.AUTH_SECRET || "dev-auth-local");
  const connectionCounts = new Map<string, number>();

  io.use(async (socket, next) => {
    try {
      const token = parseCookieHeader(socket.handshake.headers.cookie)[cookieName];
      if (!token) return next(new Error("UNAUTHORIZED"));
      const { payload } = await jwtVerify(token, secret);
      if (!payload.sub) return next(new Error("UNAUTHORIZED"));
      const user = await validateSessionToken(token);
      if (!user || user.mustChangePassword || user.status !== "ACTIVE") return next(new Error("UNAUTHORIZED"));
      socket.data.session = {
        id: user.id,
        role: user.role,
        fullName: user.fullName,
        phone: user.phone,
      } satisfies RealtimeSession;
      return next();
    } catch (error) {
      log("warn", "socket_auth_failed", { hasCookie: Boolean(socket.handshake.headers.cookie), reason: error instanceof Error ? error.message : "unknown" });
      return next(new Error("UNAUTHORIZED"));
    }
  });

  io.on("connection", async (socket) => {
    const session = socket.data.session as RealtimeSession;
    await socket.join(baseRoomsForSession(session));
    connectionCounts.set(session.id, (connectionCounts.get(session.id) ?? 0) + 1);
    await markUserOnline(session.id);
    await broadcastPresence(session.id, true, null);
    await dispatchUnreadCounts(session.id);

    const heartbeat = setInterval(() => {
      markUserOnline(session.id).catch(() => undefined);
    }, 30_000);

    socket.on("presence:subscribe", async (ack?: Ack) => {
      const participations = await prisma.conversationParticipant.findMany({
        where: { userId: session.id },
        select: { conversationId: true },
        take: 200,
      });
      const partners = await prisma.conversationParticipant.findMany({
        where: { conversationId: { in: participations.map((p) => p.conversationId) } },
        select: { userId: true },
        distinct: ["userId"],
      });
      const ids = partners.map((p) => p.userId).filter((id) => id !== session.id);
      const presence = await getPresenceMap(ids);
      if (typeof ack === "function") ack({ ok: true });
      socket.emit("presence:update", { userId: session.id, online: true, lastSeenAt: null });
      for (const [userId, online] of Object.entries(presence)) {
        socket.emit("presence:update", { userId, online, lastSeenAt: null });
      }
    });

    socket.on("conversation:join", async (conversationId: unknown, ack?: Ack) => {
      if (typeof conversationId !== "string" || !(await canAccessConversation(session, conversationId))) {
        if (typeof ack === "function") ack({ ok: false, error: "Tsy nahazo alalana." });
        return;
      }
      await socket.join(conversationRoom(conversationId));
      await markConversationDelivered(session, conversationId).catch(() => undefined);
      if (typeof ack === "function") ack({ ok: true });
    });

    socket.on("conversation:leave", (conversationId: unknown) => {
      if (typeof conversationId === "string") socket.leave(conversationRoom(conversationId));
    });

    socket.on("message:typing", async (payload: unknown) => {
      const conversationId = typeof payload === "string" ? payload : (payload as { conversationId?: string } | null)?.conversationId;
      if (typeof conversationId !== "string" || !(await canAccessConversation(session, conversationId))) return;
      socket.to(conversationRoom(conversationId)).emit("message:typing", {
        conversationId,
        userId: session.id,
        fullName: session.fullName,
      });
    });

    socket.on("message:stop-typing", async (payload: unknown) => {
      const conversationId = typeof payload === "string" ? payload : (payload as { conversationId?: string } | null)?.conversationId;
      if (typeof conversationId !== "string" || !(await canAccessConversation(session, conversationId))) return;
      socket.to(conversationRoom(conversationId)).emit("message:stop-typing", {
        conversationId,
        userId: session.id,
      });
    });

    socket.on("disconnect", async () => {
      clearInterval(heartbeat);
      const remaining = Math.max(0, (connectionCounts.get(session.id) ?? 1) - 1);
      if (remaining === 0) {
        connectionCounts.delete(session.id);
        const lastSeenAt = await markUserOffline(session.id);
        await broadcastPresence(session.id, false, lastSeenAt);
      } else {
        connectionCounts.set(session.id, remaining);
      }
    });
  });

  setLocalRealtimeEmitter(io);

  if (env.REDIS_URL) {
    try {
      const pub = createClient({ url: env.REDIS_URL, socket: { reconnectStrategy: (retries) => Math.min(1000 * 2 ** retries, 10_000) } });
      const sub = pub.duplicate();
      const adapterPub = pub.duplicate();
      const adapterSub = pub.duplicate();
      for (const client of [pub, sub, adapterPub, adapterSub]) {
        client.on("error", (error) => log("warn", "realtime_redis_error", { message: error.message }));
      }
      await Promise.all([pub.connect(), sub.connect(), adapterPub.connect(), adapterSub.connect()]);
      io.adapter(createAdapter(adapterPub, adapterSub));
      await sub.subscribe(REALTIME_CHANNEL, (message) => {
        try {
          const event = JSON.parse(message) as OutboundRealtimeEvent;
          if (event.event && event.room) io.to(event.room).emit(event.event, event.data);
        } catch (error) {
          log("warn", "realtime_invalid_event", { message: error instanceof Error ? error.message : "unknown" });
        }
      });
      log("info", "realtime_redis_adapter_ready");
    } catch (error) {
      log("warn", "realtime_redis_adapter_failed", { message: error instanceof Error ? error.message : "unknown" });
    }
  }

  return io;
}
