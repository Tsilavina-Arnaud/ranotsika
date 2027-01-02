"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, CheckCheck, Loader2, MessageSquare, Search, Send, UserPlus, Users } from "lucide-react";
import { formatDateTimeMG, formatTimeMG } from "@/lib/format";
import type { ConversationSummary, MessagePayload } from "@/lib/realtime/rooms";
import { LoadingSpinner } from "@/components/ui/feedback";
import { Modal, ModalContent, ModalTitle } from "@/components/ui/overlays";
import { RecipientDirectory } from "./recipient-directory";
import { useRealtime } from "./realtime-provider";

function statusLabel(message: MessagePayload, currentUserId: string) {
  if (message.senderId !== currentUserId) return "";
  if (message.reads?.some((r) => r.userId !== currentUserId)) return "Voakaky";
  if (message.deliveredAt) return "Voaray";
  return "Nalefa";
}

export function Messenger({
  currentUserId,
  notificationsHref,
}: {
  currentUserId: string;
  notificationsHref: string;
}) {
  const { socket, on, refreshCounts } = useRealtime();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessagePayload[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [typingBy, setTypingBy] = useState<Record<string, string>>({});
  const [showNewSupport, setShowNewSupport] = useState(false);
  const [showRecipients, setShowRecipients] = useState(false);
  const [creatingSupport, setCreatingSupport] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectedRef = useRef<string | null>(null);
  useEffect(() => {
    selectedRef.current = selectedId;
  }, [selectedId]);

  const loadConversations = async (q = "") => {
    setLoadingList(true);
    try {
      const res = await fetch(`/api/conversations?page=1&pageSize=50${q ? `&q=${encodeURIComponent(q)}` : ""}`, { cache: "no-store" });
      if (!res.ok) throw new Error("load");
      const data = (await res.json()) as { data: ConversationSummary[] };
      setConversations(data.data);
      setSelectedId((current) => current ?? data.data[0]?.id ?? null);
    } catch {
      setError("Tsy afaka nampiditra ny resaka.");
    } finally {
      setLoadingList(false);
    }
  };

  const loadMessages = async (conversationId: string, before?: string) => {
    if (before) setLoadingOlder(true);
    else setLoadingMessages(true);
    try {
      const res = await fetch(`/api/conversations/${encodeURIComponent(conversationId)}/messages?take=30${before ? `&before=${encodeURIComponent(before)}` : ""}`, { cache: "no-store" });
      if (!res.ok) throw new Error("load");
      const data = (await res.json()) as { data: MessagePayload[]; nextCursor: string | null };
      setMessages((prev) => {
        const merged = before ? [...data.data, ...prev] : data.data;
        return [...new Map(merged.map((m) => [m.id, m])).values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      });
      setNextCursor(data.nextCursor);
      setError("");
    } catch {
      setError("Tsy afaka nampiditra ny hafatra.");
    } finally {
      setLoadingMessages(false);
      setLoadingOlder(false);
    }
  };

  useEffect(() => {
    queueMicrotask(() => {
      void loadConversations();
    });
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    queueMicrotask(() => {
      setTypingBy({});
      socket?.emit("conversation:join", selectedId);
      void loadMessages(selectedId);
      fetch(`/api/conversations/${encodeURIComponent(selectedId)}/delivered`, { method: "POST" }).catch(() => undefined);
      fetch(`/api/conversations/${encodeURIComponent(selectedId)}/read`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      }).catch(() => undefined);
      void refreshCounts();
    });
  }, [selectedId, socket, refreshCounts]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  useEffect(() => {
    const offNew = on("message:new", (payload) => {
      setConversations((prev) => prev.map((c) => (c.id === payload.conversationId ? { ...c, lastMessagePreview: payload.body, lastMessageAt: payload.createdAt } : c)));
      if (selectedRef.current === payload.conversationId) {
        setMessages((prev) => (prev.some((m) => m.id === payload.id) ? prev : [...prev, payload]));
        fetch(`/api/conversations/${encodeURIComponent(payload.conversationId)}/read`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ messageId: payload.id }),
        }).catch(() => undefined);
      } else {
        loadConversations(search);
      }
      refreshCounts();
    });
    const offUpdated = on("conversation:updated", (summary) => {
      setConversations((prev) => {
        const exists = prev.some((c) => c.id === summary.id);
        const next = exists ? prev.map((c) => (c.id === summary.id ? summary : c)) : [summary, ...prev];
        return next.sort((a, b) => (b.lastMessageAt ?? "").localeCompare(a.lastMessageAt ?? ""));
      });
    });
    const offNewConversation = on("conversation:new", () => loadConversations(search));
    const offRead = on("message:read", ({ conversationId, messageIds, userId, readAt }) => {
      if (selectedRef.current !== conversationId) return;
      setMessages((prev) => prev.map((m) => {
        if (!messageIds.includes(m.id)) return m;
        const reads = [...(m.reads ?? []).filter((r) => r.userId !== userId), { userId, readAt }];
        return { ...m, reads };
      }));
    });
    const offDelivered = on("message:delivered", ({ conversationId, messageIds, deliveredAt }) => {
      if (selectedRef.current !== conversationId) return;
      setMessages((prev) => prev.map((m) => messageIds.includes(m.id) ? { ...m, deliveredAt } : m));
    });
    const offTyping = on("message:typing", ({ conversationId, userId }) => {
      if (selectedRef.current !== conversationId || userId === currentUserId) return;
      setTypingBy((prev) => ({ ...prev, [userId]: "Manoratra…" }));
    });
    const offStopTyping = on("message:stop-typing", ({ conversationId, userId }) => {
      if (selectedRef.current !== conversationId) return;
      setTypingBy((prev) => {
        const next = { ...prev };
        delete next[userId];
        return next;
      });
    });
    return () => {
      offNew();
      offUpdated();
      offNewConversation();
      offRead();
      offDelivered();
      offTyping();
      offStopTyping();
    };
  }, [on, search, currentUserId, refreshCounts]);

  const selected = conversations.find((c) => c.id === selectedId) ?? null;
  const partner = selected?.participants.find((p) => p.id !== currentUserId) ?? null;

  const handleSend = async () => {
    const body = draft.trim();
    if (!body || !selectedId || sending) return;
    setSending(true);
    setError("");
    const clientNonce = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    try {
      const res = await fetch(`/api/conversations/${encodeURIComponent(selectedId)}/messages`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ body, clientNonce }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Tsy voalefa ny hafatra.");
      }
      const data = (await res.json()) as { data: MessagePayload };
      setMessages((prev) => (prev.some((m) => m.id === data.data.id || m.clientNonce === clientNonce) ? prev : [...prev, data.data]));
      setDraft("");
      socket?.emit("message:stop-typing", selectedId);
      refreshCounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tsy voalefa ny hafatra.");
    } finally {
      setSending(false);
    }
  };

  const handleDraftChange = (value: string) => {
    setDraft(value);
    if (!selectedId) return;
    socket?.emit("message:typing", selectedId);
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => socket?.emit("message:stop-typing", selectedId), 1800);
  };

  const startSupport = async () => {
    setCreatingSupport(true);
    setError("");
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "SUPPORT" }),
      });
      if (!res.ok) throw new Error("Tsy afaka manokatra resaka fanohanana.");
      const data = (await res.json()) as { id: string };
      setShowNewSupport(false);
      await loadConversations();
      setSelectedId(data.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tsy afaka manokatra resaka.");
    } finally {
      setCreatingSupport(false);
    }
  };

  const openConversation = async (conversationId: string) => {
    setShowRecipients(false);
    await loadConversations();
    setSelectedId(conversationId);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-heading">Hafatra</h1>
          <p className="mt-1 text-sm text-muted">Mifandraisa mivantana amin’ny tompon’andraikitra sy ny fanohanana Ranotsika.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setShowRecipients(true)} className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-heading hover:bg-primary-soft xl:hidden">
            <Users className="h-4 w-4 text-secondary" aria-hidden />
            Olona
          </button>
          <Link href={notificationsHref} className="rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-heading hover:bg-background">
            Fampandrenesana
          </Link>
          <button type="button" onClick={() => setShowNewSupport((v) => !v)} className="inline-flex items-center gap-1.5 rounded-xl bg-primary-solid px-3.5 py-2 text-xs font-bold text-on-primary hover:bg-primary-solid-hover">
            <UserPlus className="h-4 w-4" aria-hidden />
            Fanohanana
          </button>
        </div>
      </div>

      {showNewSupport ? (
        <div className="card-surface flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm text-heading">Hanokatra resaka mivantana amin’ny mpitantana ambony Ranotsika ve ianao?</p>
          <button type="button" onClick={startSupport} disabled={creatingSupport} className="rounded-xl bg-primary-solid px-4 py-2 text-xs font-bold text-on-primary disabled:opacity-60">
            {creatingSupport ? "Sokafana…" : "Manokatra"}
          </button>
        </div>
      ) : null}

      {error ? <div role="alert" className="rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">{error}</div> : null}

      <div className="card-surface flex h-[min(72vh,720px)] min-h-[420px] overflow-hidden">
        <div className={`${selectedId ? "hidden md:flex" : "flex"} w-full flex-col border-r border-border md:w-80 md:shrink-0`}>
          <div className="border-b border-border p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  loadConversations(e.target.value);
                }}
                placeholder="Karohy resaka…"
                aria-label="Karohy resaka"
                className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm text-heading outline-none focus:border-primary"
              />
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {loadingList && conversations.length === 0 ? (
              <LoadingSpinner className="p-5" />
            ) : conversations.length === 0 ? (
              <div className="p-6 text-center">
                <MessageSquare className="mx-auto h-8 w-8 text-muted" aria-hidden />
                <p className="mt-3 text-sm font-semibold text-heading">Tsy mbola misy resaka</p>
                <p className="mt-1 text-xs text-muted">Tsindrio « Olona » hisafidianana mpandray na « Fanohanana » hanombohana.</p>
              </div>
            ) : (
              conversations.map((conversation) => {
                const other = conversation.participants.find((p) => p.id !== currentUserId);
                const active = conversation.id === selectedId;
                return (
                  <button
                    key={conversation.id}
                    type="button"
                    onClick={() => setSelectedId(conversation.id)}
                    className={`flex w-full items-start gap-3 border-b border-border px-4 py-3 text-left transition-colors ${active ? "bg-primary-soft" : "hover:bg-background"}`}
                  >
                    <span className="relative mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary">
                      {(conversation.titleMg || other?.fullName || "H")?.slice(0, 1).toUpperCase()}
                      {other?.online ? <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-emerald-500" /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-bold text-heading">{conversation.titleMg || other?.fullName || "Resaka"}</span>
                        {conversation.lastMessageAt ? <span className="shrink-0 text-[10px] text-muted">{formatTimeMG(new Date(conversation.lastMessageAt))}</span> : null}
                      </span>
                      <span className="mt-0.5 flex items-center justify-between gap-2">
                        <span className="truncate text-xs text-muted">{conversation.lastMessagePreview || "Tsy mbola misy hafatra"}</span>
                        {conversation.unreadCount > 0 ? (
                          <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-secondary px-1 text-[10px] font-bold text-on-secondary">{conversation.unreadCount}</span>
                        ) : null}
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className={`${selectedId ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col`}>
          {selected ? (
            <>
              <div className="flex items-center gap-3 border-b border-border px-4 py-3">
                <button type="button" onClick={() => setSelectedId(null)} className="rounded-lg p-1.5 text-muted hover:bg-background md:hidden" aria-label="Miverina amin’ny resaka">
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-heading">{selected.titleMg || partner?.fullName || "Resaka"}</p>
                  <p className="text-xs text-muted">
                    {partner ? (partner.online ? "An-tserasera izao" : partner.lastSeenAt ? `Farany hita: ${formatDateTimeMG(partner.lastSeenAt)}` : "Tsy an-tserasera") : "Resaka Ranotsika"}
                  </p>
                </div>
              </div>

              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-background/50 px-4 py-4">
                {loadingMessages ? (
                  <LoadingSpinner className="py-10" label="Entina ny hafatra…" />
                ) : messages.length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted">Tsy mbola misy hafatra amin’ity resaka ity.</p>
                ) : (
                  <>
                    {nextCursor ? (
                      <div className="text-center">
                        <button type="button" onClick={() => loadMessages(selected.id, nextCursor)} disabled={loadingOlder} className="text-xs font-semibold text-primary hover:underline disabled:opacity-60">
                          {loadingOlder ? <LoadingSpinner label="Entina ny hafatra taloha…" /> : "Asehoy ny hafatra taloha"}
                        </button>
                      </div>
                    ) : null}
                    {messages.map((message) => {
                      const mine = message.senderId === currentUserId;
                      const receipt = statusLabel(message, currentUserId);
                      return (
                        <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                          <div className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-6 ${mine ? "rounded-br-sm bg-primary-solid text-on-primary" : "rounded-bl-sm border border-border bg-surface text-heading"}`}>
                            {!mine && selected.type === "ANNOUNCEMENT" ? <p className="mb-1 text-[11px] font-bold text-primary">{message.senderName}</p> : null}
                            <p className="whitespace-pre-wrap break-words">{message.body}</p>
                            <p className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${mine ? "text-on-primary/75" : "text-muted"}`}>
                              {formatTimeMG(new Date(message.createdAt))}
                              {mine && receipt ? receipt === "Voakaky" ? <CheckCheck className="h-3 w-3" aria-hidden /> : <Check className="h-3 w-3" aria-hidden /> : null}
                              {mine && receipt ? <span>{receipt}</span> : null}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                    {Object.keys(typingBy).length > 0 ? <p className="text-xs italic text-muted">{Object.values(typingBy)[0]}</p> : null}
                    <div ref={messagesEndRef} />
                  </>
                )}
              </div>

              <div className="flex items-end gap-2 border-t border-border bg-surface p-3">
                <textarea
                  value={draft}
                  onChange={(e) => handleDraftChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  rows={1}
                  maxLength={2000}
                  placeholder="Manorata hafatra…"
                  aria-label="Manorata hafatra"
                  className="max-h-28 min-h-10 flex-1 resize-none rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-heading outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={sending || !draft.trim()}
                  aria-label="Alefaso ny hafatra"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-solid text-on-primary transition-colors hover:bg-primary-solid-hover disabled:opacity-50"
                >
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <MessageSquare className="h-10 w-10 text-primary/40" aria-hidden />
              <p className="mt-3 text-sm font-bold text-heading">Mifidiana resaka</p>
              <p className="mt-1 text-xs text-muted">Ny hafatrao dia voatahiry sy azo arahina amin’ny fotoana rehetra.</p>
            </div>
          )}
        </div>

        <div className="hidden w-72 shrink-0 flex-col border-l border-border xl:flex">
          <RecipientDirectory onConversationCreated={openConversation} />
        </div>
      </div>

      <Modal open={showRecipients} onOpenChange={setShowRecipients}>
        <ModalContent className="max-w-md p-4">
          <ModalTitle className="mb-3 pr-8 text-base font-bold text-heading">Olona hifandraisana</ModalTitle>
          <div className="h-[min(65vh,520px)] overflow-hidden rounded-xl border border-border">
            <RecipientDirectory onConversationCreated={openConversation} />
          </div>
        </ModalContent>
      </Modal>
    </div>
  );
}
