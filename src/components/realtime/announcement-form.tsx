"use client";

import { useState } from "react";
import { Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/feedback";

type WaterPointOption = { id: string; name: string };

export function AnnouncementForm({
  allowGlobal,
  waterPoints,
}: {
  allowGlobal: boolean;
  waterPoints: WaterPointOption[];
}) {
  const [titleMg, setTitleMg] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<"ALL_USERS" | "MANAGERS" | "WATER_POINT">(allowGlobal ? "ALL_USERS" : "WATER_POINT");
  const [waterPointId, setWaterPointId] = useState(waterPoints[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok?: string; error?: string }>({});

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFeedback({});
    try {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ titleMg, body, audience, ...(audience === "WATER_POINT" ? { waterPointId } : {}) }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; recipients?: number };
      if (!res.ok) throw new Error(data.error || "Tsy voalefa ny fampandrenesana.");
      setTitleMg("");
      setBody("");
      setFeedback({ ok: `Voalefa tamin’ny ${data.recipients ?? 0} mpandray.` });
    } catch (error) {
      setFeedback({ error: error instanceof Error ? error.message : "Tsy voalefa ny fampandrenesana." });
    } finally {
      setBusy(false);
    }
  };

  if (waterPoints.length === 0 && !allowGlobal) {
    return <EmptyState title="Tsy misy toerana fakana rano voatendry" description="Tsy afaka mandefa fampandrenesana amin’ny mpampiasa ianao amin’izao." />;
  }

  return (
    <form onSubmit={submit} className="card-surface space-y-4 p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <Megaphone className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <h2 className="text-base font-bold text-heading">Mandefa fampandrenesana</h2>
          <p className="text-xs text-muted">Hafatra ankapobeny voatahiry sy hita ao amin’ny « Hafatra » an’ny mpandray.</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-muted">
          Lohahevitra
          <input
            value={titleMg}
            onChange={(e) => setTitleMg(e.target.value)}
            required
            minLength={2}
            maxLength={120}
            placeholder="Ohatra: Fanovana ora fisokafana"
            className="h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm normal-case tracking-normal text-heading outline-none focus:border-primary"
          />
        </label>
        <label className="space-y-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-muted">
          Iza no handray?
          <select
            value={audience}
            onChange={(e) => setAudience(e.target.value as typeof audience)}
            className="h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm normal-case tracking-normal text-heading outline-none focus:border-primary"
          >
            {allowGlobal ? <option value="ALL_USERS">Mpampiasa sy tompon’andraikitra rehetra</option> : null}
            {allowGlobal ? <option value="MANAGERS">Tompon’andraikitra rehetra</option> : null}
            <option value="WATER_POINT">Mpampiasa tao amin’ny toerana iray</option>
          </select>
        </label>
      </div>

      {audience === "WATER_POINT" ? (
        <label className="block space-y-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-muted">
          Toerana fakana rano
          <select
            value={waterPointId}
            onChange={(e) => setWaterPointId(e.target.value)}
            required
            className="h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm normal-case tracking-normal text-heading outline-none focus:border-primary"
          >
            {waterPoints.map((wp) => <option key={wp.id} value={wp.id}>{wp.name}</option>)}
          </select>
        </label>
      ) : null}

      <label className="block space-y-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-muted">
        Votoatiny
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
          maxLength={2000}
          rows={3}
          placeholder="Soraty eto ny fampahalalana ho an’ny mpandray…"
          className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm normal-case tracking-normal text-heading outline-none focus:border-primary"
        />
      </label>

      {feedback.error ? <p role="alert" className="text-sm font-semibold text-danger">{feedback.error}</p> : null}
      {feedback.ok ? <p className="text-sm font-semibold text-success">{feedback.ok}</p> : null}

      <div className="flex justify-end">
        <Button type="submit" disabled={busy}>
          {busy ? "Alefaso…" : "Alefaso ny fampandrenesana"}
        </Button>
      </div>
    </form>
  );
}
