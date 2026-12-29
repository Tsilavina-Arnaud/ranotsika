"use client";

import { useState } from "react";
import { Loader2, MapPin, Search, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function LocationCoordinatesField({
  defaultLatitude,
  defaultLongitude,
}: {
  defaultLatitude?: number | null;
  defaultLongitude?: number | null;
}) {
  const [latitude, setLatitude] = useState(defaultLatitude != null ? String(defaultLatitude) : "");
  const [longitude, setLongitude] = useState(defaultLongitude != null ? String(defaultLongitude) : "");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error" | "info"; text: string } | null>(null);

  const hasCoords = Boolean(latitude && longitude);

  async function runSearch(explicitQuery?: string) {
    const q = (explicitQuery ?? query).trim();
    if (q.length < 3) {
      setFeedback({ kind: "info", text: "Ampidiro aloha ny adiresy, fokontany na distrika hitadiavana toerana." });
      return;
    }
    setQuery(q);
    setSearching(true);
    setFeedback(null);
    try {
      const response = await fetch(`/api/admin/geocode?q=${encodeURIComponent(q)}`);
      const data = (await response.json()) as { latitude?: number; longitude?: number; displayName?: string; error?: string };
      if (!response.ok || typeof data.latitude !== "number" || typeof data.longitude !== "number") {
        setFeedback({ kind: "error", text: data.error || "Tsy hita ny toerana. Andramo filazana hafa mazava kokoa." });
        return;
      }
      setLatitude(String(Number(data.latitude.toFixed(6))));
      setLongitude(String(Number(data.longitude.toFixed(6))));
      setDisplayName(data.displayName || q);
      setFeedback({ kind: "success", text: "Voahena ny latitude sy longitude. Hotehirizina amin’ny base de données rehefa tehirizina ny formulaire." });
    } catch {
      setFeedback({ kind: "error", text: "Tsy afaka nifandray tamin’ny serivisy toerana. Avelao hofenina mandeha ho azy ny serveur." });
    } finally {
      setSearching(false);
    }
  }

  function searchFromFormAddress(form?: HTMLFormElement | null) {
    if (!form) {
      void runSearch(query);
      return;
    }
    const readField = (name: string) => {
      const el = form.elements.namedItem(name);
      return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el.value.trim() : "";
    };
    const parts = [readField("address"), readField("fokontany"), readField("commune"), readField("district"), readField("region")]
      .filter(Boolean)
      .filter((value, index, arr) => arr.findIndex((other) => other.toLowerCase() === value.toLowerCase()) === index);
    void runSearch(parts.join(", "));
  }

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-surface-alt/40 p-4 sm:col-span-2">
      <input type="hidden" name="latitude" value={latitude} />
      <input type="hidden" name="longitude" value={longitude} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-primary" aria-hidden />
          <span className="text-sm font-semibold text-heading">Toerana amin’ny sarintany (latitude / longitude)</span>
        </div>
        <Badge variant={hasCoords ? "success" : "warning"}>{hasCoords ? "Voafaritra" : "Hofenina mandeha ho azy"}</Badge>
      </div>

      <p className="text-xs leading-5 text-muted">
        Tsy voatery ampidirina tanana ireo tsipiriany ireo. Raha tsy fenoina dia karohin’ny rafitra mandeha ho azy arakaraka ny adiresy/fokontany ary tehirizina amin’ny tabilaon’ny toerana rano.
      </p>

      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void runSearch();
              }
            }}
            placeholder="Karohy toerana: ohatra, Ambohidratrimo, Analamanga"
            aria-label="Karohy ny toerana hahitana ny latitude sy longitude"
            className="pl-10"
          />
        </div>
        <Button type="button" variant="outline" onClick={() => void runSearch()} disabled={searching} className="shrink-0">
          {searching ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Search className="h-4 w-4" aria-hidden />}
          {searching ? "Mikaroka..." : "Tadiavo"}
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={(event) => searchFromFormAddress(event.currentTarget.form)} disabled={searching} className="h-8 px-2 text-xs">
          <Sparkles className="h-3.5 w-3.5" aria-hidden />
          Tadiavo avy amin’ny adiresy sy fokontany eto amin’ny formulaire
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-heading">Latitude</label>
          <Input value={latitude} readOnly aria-label="Latitude" placeholder="Hofenina mandeha ho azy" className="cursor-default bg-surface text-xs font-medium tabular-nums" />
        </div>
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-heading">Longitude</label>
          <Input value={longitude} readOnly aria-label="Longitude" placeholder="Hofenina mandeha ho azy" className="cursor-default bg-surface text-xs font-medium tabular-nums" />
        </div>
      </div>

      {displayName && hasCoords ? <p className="text-[11px] text-muted">Toerana hita: {displayName}</p> : null}
      {feedback ? (
        <p className={feedback.kind === "error" ? "text-xs font-medium text-danger" : feedback.kind === "success" ? "text-xs font-medium text-success" : "text-xs text-muted"}>
          {feedback.text}
        </p>
      ) : null}
    </div>
  );
}
