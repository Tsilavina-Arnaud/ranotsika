"use client";

import { useState } from "react";
import { ArrowRight, Check, Clock3, RotateCcw } from "lucide-react";
import { Field, Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const WEEK_DAYS = ["Alatsinainy", "Talata", "Alarobia", "Alakamisy", "Zoma", "Sabotsy", "Alahady"] as const;

const HOUR_PRESETS = [
  { label: "05:00 – 18:00", start: "05:00", end: "18:00" },
  { label: "06:00 – 17:00", start: "06:00", end: "17:00" },
  { label: "06:00 – 19:00", start: "06:00", end: "19:00" },
];

function parseHours(raw?: string | null) {
  if (!raw) return { start: "", end: "" };
  const matches = Array.from(raw.matchAll(/(\d{1,2}):(\d{2})/g))
    .slice(0, 2)
    .map((m) => `${m[1].padStart(2, "0")}:${m[2]}`);
  return { start: matches[0] ?? "", end: matches[1] ?? "" };
}

function parseDays(raw?: string | null): { selected: number[]; custom: string } {
  if (!raw) return { selected: [], custom: "" };
  const lower = raw.toLowerCase();
  if (/isan.?andro|rehetra|tous les jours/.test(lower)) {
    return { selected: WEEK_DAYS.map((_, i) => i), custom: "" };
  }
  const matched = WEEK_DAYS.map((day, i) => ({ i, pos: lower.indexOf(day.toLowerCase()) }))
    .filter((entry) => entry.pos >= 0)
    .sort((a, b) => a.pos - b.pos)
    .map((entry) => entry.i);

  const unique = [...new Set(matched)];
  if (unique.length === 0) return { selected: [], custom: raw };

  const hasRangeSeparator = /[-–]|hatramin/.test(lower);
  if (unique.length >= 2 && hasRangeSeparator) {
    const min = Math.min(...unique);
    const max = Math.max(...unique);
    return {
      selected: Array.from({ length: max - min + 1 }, (_, idx) => min + idx),
      custom: "",
    };
  }
  return { selected: unique.sort((a, b) => a - b), custom: "" };
}

function formatDays(selected: number[]) {
  const sorted = [...new Set(selected)].sort((a, b) => a - b);
  if (sorted.length === 0) return "";
  if (sorted.length === WEEK_DAYS.length) return "Alatsinainy - Alahady (isan'andro)";
  const isContiguous = sorted[sorted.length - 1] - sorted[0] + 1 === sorted.length;
  if (sorted.length === 1) return WEEK_DAYS[sorted[0]];
  if (isContiguous) return `${WEEK_DAYS[sorted[0]]} - ${WEEK_DAYS[sorted[sorted.length - 1]]}`;
  return sorted.map((i) => WEEK_DAYS[i]).join(", ");
}

export function OpeningScheduleFields({
  defaultHours,
  defaultDays,
}: {
  defaultHours?: string | null;
  defaultDays?: string | null;
}) {
  const initialHours = parseHours(defaultHours);
  const initialDays = parseDays(defaultDays);

  const [start, setStart] = useState(initialHours.start);
  const [end, setEnd] = useState(initialHours.end);
  const [selectedDays, setSelectedDays] = useState<number[]>(initialDays.selected);
  const [customDays, setCustomDays] = useState(initialDays.custom);

  const hoursValue = start && end ? `${start} - ${end}` : "";
  const daysValue = formatDays(selectedDays) || customDays;
  const partialHours = Boolean(start) !== Boolean(end);
  const invalidRange = Boolean(start && end && end <= start);

  function toggleDay(index: number) {
    setCustomDays("");
    setSelectedDays((prev) =>
      prev.includes(index) ? prev.filter((item) => item !== index) : [...prev, index],
    );
  }

  return (
    <div className="space-y-5 rounded-2xl border border-border bg-surface-alt/40 p-4 sm:col-span-2 sm:p-5">
      <input type="hidden" name="openingHours" value={hoursValue} />
      <input type="hidden" name="openingDays" value={daysValue} />

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock3 className="h-4 w-4 text-primary" aria-hidden />
            <span className="text-sm font-semibold text-heading">Ora fisokafana</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {HOUR_PRESETS.map((preset) => {
              const active = start === preset.start && end === preset.end;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setStart(preset.start);
                    setEnd(preset.end);
                  }}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                    active
                      ? "border-primary bg-primary-soft text-primary-dark"
                      : "border-border bg-surface text-muted hover:border-primary/40 hover:text-heading",
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
            {hoursValue || start || end ? (
              <button
                type="button"
                onClick={() => {
                  setStart("");
                  setEnd("");
                }}
                className="rounded-full p-1.5 text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                aria-label="Fafana ny ora fisokafana"
                title="Fafana"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              </button>
            ) : null}
          </div>
        </div>

        <div className="grid items-start gap-3 sm:grid-cols-[1fr_auto_1fr]">
          <Field label="Ora misokatra">
            <Input
              name="openingStart"
              type="time"
              value={start}
              required={partialHours}
              onChange={(event) => setStart(event.target.value)}
            />
          </Field>
          <div className="hidden pt-11 text-muted sm:block">
            <ArrowRight className="h-4 w-4" aria-hidden />
          </div>
          <Field label="Ora mikatona">
            <Input
              name="openingEnd"
              type="time"
              value={end}
              required={partialHours}
              onChange={(event) => setEnd(event.target.value)}
            />
          </Field>
        </div>
        {invalidRange ? (
          <p className="text-xs font-medium text-warning">Marihina: ny ora mikatona dia tokony ho aorian’ny ora misokatra.</p>
        ) : null}
      </div>

      <div className="space-y-3 border-t border-border pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold text-heading">Andro fisokafana</span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setCustomDays("");
                setSelectedDays([0, 1, 2, 3, 4, 5]);
              }}
              className="rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-muted transition-colors hover:border-primary/40 hover:text-heading"
            >
              Alatsinainy – Sabotsy
            </button>
            <button
              type="button"
              onClick={() => {
                setCustomDays("");
                setSelectedDays([0, 1, 2, 3, 4, 5, 6]);
              }}
              className="rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-muted transition-colors hover:border-primary/40 hover:text-heading"
            >
              Isan’andro
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Andro fisokafana">
          {WEEK_DAYS.map((day, index) => {
            const active = selectedDays.includes(index);
            return (
              <button
                key={day}
                type="button"
                aria-pressed={active}
                onClick={() => toggleDay(index)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all active:scale-[0.98]",
                  active
                    ? "border-primary-solid bg-primary-solid text-on-primary shadow-[0_2px_8px_rgba(7,85,201,0.18)]"
                    : "border-border bg-surface text-heading hover:border-primary/40 hover:bg-primary-soft",
                )}
              >
                {active ? <Check className="h-3.5 w-3.5" aria-hidden /> : null}
                {day}
              </button>
            );
          })}
        </div>

        {daysValue ? (
          <p className="text-xs text-muted">
            Valiny voatahiry: <span className="font-semibold text-heading">{daysValue}</span>
          </p>
        ) : (
          <p className="text-xs text-muted">Tsy voafetra (afaka milaza manokana ny andro). </p>
        )}
      </div>
    </div>
  );
}
