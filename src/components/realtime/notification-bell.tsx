"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { LoadingSpinner } from "@/components/ui/feedback";
import { formatDateTimeMG } from "@/lib/format";
import type { NotificationPayload } from "@/lib/realtime/rooms";
import { useRealtime } from "./realtime-provider";

type NotificationItem = NotificationPayload;

export function NotificationBell({ notificationsHref }: { notificationsHref: string }) {
  const { counts, setCounts, on } = useRealtime();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/notifications?page=1&pageSize=10", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { data: NotificationItem[]; unreadNotifications: number; unreadMessages: number };
        setItems(data.data);
        setCounts({ unreadNotifications: data.unreadNotifications, unreadMessages: data.unreadMessages });
      }
    } finally {
      setLoading(false);
    }
  }, [setCounts]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onClick = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  useEffect(() => {
    const offNew = on("notification:new", (payload) => {
      setItems((prev) => [payload, ...prev.filter((item) => item.id !== payload.id)].slice(0, 10));
    });
    const offRead = on("notification:read-all", () => {
      setItems((prev) => prev.map((item) => ({ ...item, isRead: true })));
    });
    const offReadIds = on("notification:read", ({ ids }) => {
      setItems((prev) => prev.map((item) => (ids.includes(item.id) ? { ...item, isRead: true } : item)));
    });
    return () => {
      offNew();
      offRead();
      offReadIds();
    };
  }, [on]);

  const markRead = async (ids: string[]) => {
    const res = await fetch("/api/notifications", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(ids.length === 0 ? { action: "read-all" } : { action: "read", ids }),
    });
    if (res.ok) await load();
  };

  const unread = counts.unreadNotifications;

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void load();
        }}
        aria-label="Fampandrenesana"
        aria-expanded={open}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-border text-heading transition-colors hover:bg-background"
      >
        <Bell className="h-5 w-5" aria-hidden />
        {unread > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-on-danger">
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_18px_48px_rgba(8,43,99,0.16)]">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <p className="text-sm font-bold text-heading">Fampandrenesana</p>
            {unread > 0 ? (
              <button
                type="button"
                onClick={() => markRead([])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden />
                Vakio ny rehetra
              </button>
            ) : null}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {loading && items.length === 0 ? (
              <LoadingSpinner className="px-4 py-6" />
            ) : items.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted">Tsy mbola misy fampandrenesana.</p>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (!item.isRead) markRead([item.id]);
                  }}
                  className={`block w-full border-b border-border px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-background ${item.isRead ? "" : "bg-primary-soft/40"}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold text-heading">{item.titleMg}</p>
                    {!item.isRead ? <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" /> : null}
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted">{item.messageMg}</p>
                  <time className="mt-1 block text-[11px] text-muted">{formatDateTimeMG(new Date(item.createdAt))}</time>
                </button>
              ))
            )}
          </div>
          <div className="border-t border-border px-4 py-2.5 text-center">
            <Link href={notificationsHref} onClick={() => setOpen(false)} className="text-xs font-bold text-primary hover:underline">
              Jereo ny fampandrenesana rehetra
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
