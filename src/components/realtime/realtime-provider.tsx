"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { toast } from "sonner";
import type { MessagePayload, NotificationPayload, RealtimeCounts, SocketEventMap } from "@/lib/realtime/rooms";

type RealtimeContextValue = {
  socket: Socket | null;
  connected: boolean;
  counts: RealtimeCounts;
  setCounts: (value: RealtimeCounts | ((prev: RealtimeCounts) => RealtimeCounts)) => void;
  refreshCounts: () => Promise<void>;
  on: <K extends keyof SocketEventMap>(event: K, handler: (data: SocketEventMap[K]) => void) => () => void;
};

const RealtimeContext = createContext<RealtimeContextValue | null>(null);

export function RealtimeProvider({
  children,
  initialCounts = { unreadNotifications: 0, unreadMessages: 0 },
}: {
  children: React.ReactNode;
  initialCounts?: RealtimeCounts;
}) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [counts, setCounts] = useState<RealtimeCounts>(initialCounts);
  const socketRef = useRef<Socket | null>(null);

  const refreshCounts = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications/count", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as RealtimeCounts;
      setCounts(data);
    } catch {}
  }, []);

  useEffect(() => {
    const client = io(process.env.NEXT_PUBLIC_REALTIME_URL || undefined, {
      path: "/socket.io",
      withCredentials: true,
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionDelay: 500,
      reconnectionDelayMax: 10_000,
    });
    socketRef.current = client;
    queueMicrotask(() => {
      setSocket(client);
      void refreshCounts();
    });

    const handleConnect = () => {
      setConnected(true);
      client.emit("presence:subscribe");
      refreshCounts();
    };
    const handleDisconnect = () => setConnected(false);
    const handleNotification = (payload: NotificationPayload) => {
      setCounts((prev) => ({ ...prev, unreadNotifications: prev.unreadNotifications + 1 }));
      toast(payload.titleMg, { description: payload.messageMg });
    };
    const handleMessage = (payload: MessagePayload) => {
      client.emit("conversation:join", payload.conversationId);
      refreshCounts();
    };

    client.on("connect", handleConnect);
    client.on("disconnect", handleDisconnect);
    client.on("notification:new", handleNotification);
    client.on("notification:count", (data: RealtimeCounts) => setCounts(data));
    client.on("message:new", handleMessage);

    return () => {
      client.off("connect", handleConnect);
      client.off("disconnect", handleDisconnect);
      client.off("notification:new", handleNotification);
      client.off("notification:count");
      client.off("message:new", handleMessage);
      client.disconnect();
      socketRef.current = null;
      setSocket(null);
      setConnected(false);
    };
  }, [refreshCounts]);

  const on = useCallback(<K extends keyof SocketEventMap>(event: K, handler: (data: SocketEventMap[K]) => void) => {
    const client = socket;
    if (!client) return () => {};
    const emitter = client as unknown as {
      on: (event: string, listener: (data: unknown) => void) => void;
      off: (event: string, listener: (data: unknown) => void) => void;
    };
    const listener = handler as (data: unknown) => void;
    emitter.on(event, listener);
    return () => {
      emitter.off(event, listener);
    };
  }, [socket]);

  return (
    <RealtimeContext.Provider value={{ socket, connected, counts, setCounts, refreshCounts, on }}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  const context = useContext(RealtimeContext);
  if (!context) throw new Error("useRealtime must be used inside RealtimeProvider");
  return context;
}
