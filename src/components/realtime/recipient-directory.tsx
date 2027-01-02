"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, MessageCircle, Search, Users } from "lucide-react";
import { LoadingSpinner } from "@/components/ui/feedback";
import type { RecipientPayload } from "@/lib/realtime/rooms";

const ROLE_LABELS: Record<string, string> = {
  USER: "Mpampiasa",
  MANAGER: "Tompon’andraikitra",
  SUPER_ADMIN: "Mpitantana ambony",
};

export function RecipientDirectory({ onConversationCreated }: { onConversationCreated: (conversationId: string) => void }) {
  const [query, setQuery] = useState("");
  const [recipients, setRecipients] = useState<RecipientPayload[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [creatingId, setCreatingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    controllerRef.current?.abort();
    controllerRef.current = controller;
    const timer = setTimeout(() => {
      queueMicrotask(() => {
        setLoading(true);
        setError("");
        fetch(`/api/conversations/recipients?page=1&pageSize=10&q=${encodeURIComponent(query.trim())}`, { cache: "no-store", signal: controller.signal })
          .then(async (res) => {
            if (!res.ok) throw new Error("load");
            return (await res.json()) as { data: RecipientPayload[]; total: number; page: number; hasMore: boolean };
          })
          .then((data) => {
            if (controller.signal.aborted) return;
            setRecipients(data.data);
            setTotal(data.total);
            setPage(data.page);
            setHasMore(data.hasMore);
          })
          .catch((err: unknown) => {
            if (controller.signal.aborted) return;
            setError(err instanceof Error && err.name === "AbortError" ? "" : "Tsy afaka nampiditra ny olona.");
          })
          .finally(() => {
            if (!controller.signal.aborted) setLoading(false);
          });
      });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const loadMore = async () => {
    if (!hasMore || loadingMore) return;
    setLoadingMore(true);
    setError("");
    try {
      const nextPage = page + 1;
      const res = await fetch(`/api/conversations/recipients?page=${nextPage}&pageSize=10&q=${encodeURIComponent(query.trim())}`, { cache: "no-store" });
      if (!res.ok) throw new Error("load");
      const data = (await res.json()) as { data: RecipientPayload[]; total: number; page: number; hasMore: boolean };
      setRecipients((prev) => [...new Map([...prev, ...data.data].map((r) => [r.id, r])).values()]);
      setTotal(data.total);
      setPage(data.page);
      setHasMore(data.hasMore);
    } catch {
      setError("Tsy afaka nampiditra bebe kokoa.");
    } finally {
      setLoadingMore(false);
    }
  };

  const startConversation = async (recipient: RecipientPayload) => {
    if (creatingId) return;
    setCreatingId(recipient.id);
    setError("");
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "DIRECT", partnerId: recipient.id }),
      });
      if (!res.ok) throw new Error("create");
      const data = (await res.json()) as { id: string };
      onConversationCreated(data.id);
    } catch {
      setError("Tsy afaka nanokatra resaka.");
    } finally {
      setCreatingId(null);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-border p-3">
        <p className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.06em] text-heading">
          <Users className="h-4 w-4 text-secondary" aria-hidden />
          Olona hifandraisana
        </p>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Karohy anarana na laharana…"
            aria-label="Karohy olona hifandraisana"
            className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm text-heading outline-none focus:border-primary"
          />
        </div>
        <p className="mt-2 text-[11px] text-muted">{total} olona hita · 10 isaky ny pejy</p>
      </div>

      {error ? <p role="alert" className="border-b border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">{error}</p> : null}

      <div className="min-h-0 flex-1 overflow-y-auto">
        {loading && recipients.length === 0 ? (
          <LoadingSpinner className="p-5" />
        ) : recipients.length === 0 ? (
          <div className="p-6 text-center">
            <Users className="mx-auto h-8 w-8 text-muted" aria-hidden />
            <p className="mt-3 text-sm font-semibold text-heading">Tsy misy olona hita</p>
            <p className="mt-1 text-xs text-muted">Andramo anarana na laharana hafa.</p>
          </div>
        ) : (
          recipients.map((recipient) => (
            <button
              key={recipient.id}
              type="button"
              onClick={() => startConversation(recipient)}
              disabled={creatingId !== null}
              aria-label={`Handefa hafatra amin’i ${recipient.fullName}`}
              className="flex w-full items-center gap-2.5 border-b border-border px-3 py-2.5 text-left transition-colors hover:bg-primary-soft disabled:opacity-60"
            >
              <span className="relative mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary-soft text-xs font-bold text-secondary-dark">
                {recipient.fullName.slice(0, 1).toUpperCase()}
                {recipient.online ? <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-emerald-500" /> : null}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-bold text-heading">{recipient.fullName}</span>
                <span className="mt-0.5 block truncate text-[11px] text-muted">
                  {ROLE_LABELS[recipient.role] ?? recipient.role} · {recipient.phone}
                </span>
              </span>
              {creatingId === recipient.id ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" aria-hidden /> : <MessageCircle className="h-4 w-4 shrink-0 text-primary" aria-hidden />}
            </button>
          ))
        )}
        {hasMore ? (
          <div className="p-3 text-center">
            <button
              type="button"
              onClick={loadMore}
              disabled={loadingMore}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-semibold text-heading hover:bg-primary-soft disabled:opacity-60"
            >
              {loadingMore ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : null}
              Asehoy bebe kokoa
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
