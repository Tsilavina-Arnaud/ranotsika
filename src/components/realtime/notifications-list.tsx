"use client";

import { useEffect, useState } from "react";
import { BellRing, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";
import { Pagination } from "@/components/ui/pagination";
import { formatDateTimeMG } from "@/lib/format";
import type { NotificationPayload } from "@/lib/realtime/rooms";
import { useRealtime } from "./realtime-provider";

type Preferences = {
  inAppEnabled: boolean;
  soundEnabled: boolean;
  desktopEnabled: boolean;
  messageNotificationsEnabled: boolean;
  announcementEnabled: boolean;
  queueNotificationsEnabled: boolean;
};

export function NotificationsList({
  initialData,
  initialTotal,
  initialPreferences,
  page,
  pageSize,
  basePath,
}: {
  initialData: NotificationPayload[];
  initialTotal: number;
  initialPreferences: Preferences;
  page: number;
  pageSize: number;
  basePath: string;
}) {
  const { on, setCounts } = useRealtime();
  const [items, setItems] = useState<NotificationPayload[]>(initialData);
  const [total, setTotal] = useState(initialTotal);
  const [preferences, setPreferences] = useState<Preferences>(initialPreferences);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const offNew = on("notification:new", (payload) => {
      setItems((prev) => (prev.some((i) => i.id === payload.id) ? prev : [payload, ...prev].slice(0, pageSize)));
      setTotal((prev) => prev + 1);
    });
    const offAll = on("notification:read-all", () => {
      setItems((prev) => prev.map((i) => ({ ...i, isRead: true })));
    });
    const offIds = on("notification:read", ({ ids }) => {
      setItems((prev) => prev.map((i) => (ids.includes(i.id) ? { ...i, isRead: true } : i)));
    });
    return () => {
      offNew();
      offAll();
      offIds();
    };
  }, [on, pageSize]);

  const post = async (body: Record<string, unknown>) => {
    setBusy(true);
    try {
      const res = await fetch("/api/notifications", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { preferences?: Preferences };
      if (data.preferences) setPreferences(data.preferences);
      if (body.action === "read-all") setItems((prev) => prev.map((i) => ({ ...i, isRead: true })));
      if (body.action === "read" && Array.isArray(body.ids)) {
        const ids = body.ids as string[];
        setItems((prev) => prev.map((i) => (ids.includes(i.id) ? { ...i, isRead: true } : i)));
      }
      const countRes = await fetch("/api/notifications/count", { cache: "no-store" });
      if (countRes.ok) setCounts((await countRes.json()) as { unreadNotifications: number; unreadMessages: number });
    } finally {
      setBusy(false);
    }
  };

  const togglePreference = (key: keyof Preferences) => {
    setPreferences((prev) => ({ ...prev, [key]: !prev[key] }));
    post({ action: "preferences", [key]: !preferences[key] });
  };

  const unread = items.filter((i) => !i.isRead).length;

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">{unread > 0 ? `${unread} tsy mbola voavaky amin’ity pejy ity` : "Voavaky avokoa ny fampandrenesana amin’ity pejy ity"}</p>
        {unread > 0 ? (
          <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => post({ action: "read-all" })}>
            <CheckCheck className="h-4 w-4" aria-hidden />
            Mariho ho voavaky ny rehetra
          </Button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <EmptyState title="Tsy mbola misy fampandrenesana" description="Hisy fampandrenesana rehefa mamandrika na manova laharana ianao." />
      ) : (
        <div className="card-surface divide-y divide-border overflow-hidden">
          {items.map((notification) => (
            <article
              key={notification.id}
              className={`flex gap-4 p-5 ${notification.isRead ? "" : "bg-primary-soft/30"}`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <BellRing className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h2 className="font-bold text-heading">{notification.titleMg}</h2>
                  <time className="shrink-0 text-xs text-muted">{formatDateTimeMG(notification.createdAt)}</time>
                </div>
                <p className="mt-1 text-sm leading-6 text-muted">{notification.messageMg}</p>
                {!notification.isRead ? (
                  <button
                    type="button"
                    onClick={() => post({ action: "read", ids: [notification.id] })}
                    className="mt-2 inline-block rounded-full bg-primary-solid px-2.5 py-1 text-[11px] font-bold text-on-primary hover:bg-primary-solid-hover"
                  >
                    Vaovao • Mariho ho voavaky
                  </button>
                ) : null}
              </div>
            </article>
          ))}
          <Pagination page={page} totalPages={Math.max(1, Math.ceil(total / pageSize))} total={total} pageSize={pageSize} basePath={basePath} />
        </div>
      )}

      <section className="card-surface p-5 sm:p-6">
        <h2 className="text-sm font-bold text-heading">Safidy fampandrenesana</h2>
        <p className="mt-1 text-xs text-muted">Fidio ny karazana vaovao tianao ho raisina avy hatrany.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {([
            ["inAppEnabled", "Fampandrenesana anatiny"],
            ["soundEnabled", "Feo fampandrenesana"],
            ["desktopEnabled", "Fampandrenesana eo amin’ny birao"],
            ["messageNotificationsEnabled", "Hafatra vaovao"],
            ["announcementEnabled", "Fampandrenesana ankapobeny"],
            ["queueNotificationsEnabled", "Laharana sy filaharana"],
          ] as [keyof Preferences, string][]).map(([key, label]) => (
            <label key={key} className="flex items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-2.5 text-sm text-heading">
              <span>{label}</span>
              <input
                type="checkbox"
                checked={preferences[key]}
                onChange={() => togglePreference(key)}
                className="h-4 w-4 accent-[var(--primary)]"
              />
            </label>
          ))}
        </div>
      </section>
    </div>
  );
}
