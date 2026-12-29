"use client";

import * as React from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const MONTHS_FR = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];
const DAYS_FR = ["Lu", "Ma", "Me", "Je", "Ve", "Sa", "Di"];

function pad(n: number) {
  return String(n).padStart(2, "0");
}
function toISODate(y: number, m: number, d: number) {
  return `${y}-${pad(m + 1)}-${pad(d)}`;
}
function parseISODate(value?: string | null) {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  const date = new Date(y, mo, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo || date.getDate() !== d) return null;
  return { y, m: mo, d };
}
function formatDisplay(value: string) {
  const p = parseISODate(value);
  if (!p) return "";
  return `${pad(p.d)}/${pad(p.m + 1)}/${p.y}`;
}
function daysInMonth(y: number, m: number) {
  return new Date(y, m + 1, 0).getDate();
}
function mondayIndex(y: number, m: number) {
  // JS: 0=Sun..6=Sat -> Mon-first 0..6
  return (new Date(y, m, 1).getDay() + 6) % 7;
}
function clampMonth(y: number, m: number) {
  while (m < 0) { y -= 1; m += 12; }
  while (m > 11) { y += 1; m -= 12; }
  return { y, m };
}
type DatePickerProps = {
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  min?: string;
  max?: string;
  required?: boolean;
  disabled?: boolean;
  id?: string;
  className?: string;
  placeholder?: string;
  "aria-describedby"?: string;
};

export function DatePicker({
  name,
  value,
  defaultValue = "",
  onChange,
  min,
  max,
  required,
  disabled,
  id,
  className,
  placeholder = "jj/mm/aaaa",
  "aria-describedby": ariaDescribedBy,
}: DatePickerProps) {
  const isControlled = value !== undefined;
  const [internal, setInternal] = React.useState(defaultValue);
  const current = isControlled ? value : internal;
  const parsed = parseISODate(current);
  const today = new Date();
  const initialView = parsed ?? { y: today.getFullYear(), m: today.getMonth(), d: today.getDate() };
  const [view, setView] = React.useState<{ y: number; m: number }>({ y: initialView.y, m: initialView.m });
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const hiddenRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  function openPicker() {
    if (disabled) return;
    const base = parseISODate(current) ?? { y: today.getFullYear(), m: today.getMonth(), d: today.getDate() };
    setView({ y: base.y, m: base.m });
    setOpen(true);
  }

  const minP = parseISODate(min);
  const maxP = parseISODate(max);

  function isDisabledDay(y: number, m: number, d: number) {
    const iso = toISODate(y, m, d);
    if (min && iso < min) return true;
    if (max && iso > max) return true;
    return false;
  }

  function commit(next: string) {
    if (!isControlled) setInternal(next);
    onChange?.(next);
    if (hiddenRef.current) hiddenRef.current.value = next;
    setOpen(false);
  }

  const total = daysInMonth(view.y, view.m);
  const offset = mondayIndex(view.y, view.m);
  const cells: Array<{ y: number; m: number; d: number; outside: boolean }> = [];
  const prev = clampMonth(view.y, view.m - 1);
  const prevTotal = daysInMonth(prev.y, prev.m);
  for (let i = offset - 1; i >= 0; i--) cells.push({ y: prev.y, m: prev.m, d: prevTotal - i, outside: true });
  for (let d = 1; d <= total; d++) cells.push({ y: view.y, m: view.m, d, outside: false });
  const next = clampMonth(view.y, view.m + 1);
  for (let d = 1; cells.length % 7 !== 0; d++) cells.push({ y: next.y, m: next.m, d, outside: true });

  const canPrev = !minP || view.y > minP.y || (view.y === minP.y && view.m > minP.m);
  const canNext = !maxP || view.y < maxP.y || (view.y === maxP.y && view.m < maxP.m);
  const display = formatDisplay(current);

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <input
        ref={hiddenRef}
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-px w-px opacity-0"
        name={name}
        value={current}
        onChange={() => {}}
        required={required}
        disabled={disabled}
      />
      <button
        type="button"
        id={id}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-describedby={ariaDescribedBy}
        onClick={() => (open ? setOpen(false) : openPicker())}
        className={cn(
          "group flex h-[52px] w-full items-center gap-3 rounded-xl border border-border bg-surface px-3 text-left text-sm shadow-[0_1px_2px_rgba(8,43,99,0.03)] transition-all hover:border-primary/40 focus:border-primary focus:outline-none focus:ring-3 focus:ring-primary/12 disabled:cursor-not-allowed disabled:bg-neutral-soft disabled:text-muted",
          open && "border-primary ring-3 ring-primary/12",
        )}
      >
        <span className={cn(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors",
          open || display ? "bg-primary-solid text-on-primary" : "bg-primary-soft text-primary-dark group-focus:bg-primary-solid group-focus:text-on-primary",
        )}>
          <CalendarDays className="h-4 w-4" aria-hidden />
        </span>
        <span className={cn("min-w-0 flex-1 truncate tabular-nums", display ? "font-semibold text-foreground" : "text-muted")}>
          {display || placeholder}
        </span>
      </button>

      {open ? (
        <div role="dialog" aria-label="Misafidy daty" className="absolute z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-border bg-surface p-3 shadow-[0_16px_40px_rgba(8,43,99,0.16)]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <button type="button" disabled={!canPrev} onClick={() => setView((v) => clampMonth(v.y, v.m - 1))} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-primary-soft hover:text-primary disabled:opacity-35" aria-label="Volana teo aloha">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="text-sm font-bold text-heading">{MONTHS_FR[view.m]} {view.y}</div>
            <button type="button" disabled={!canNext} onClick={() => setView((v) => clampMonth(v.y, v.m + 1))} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-primary-soft hover:text-primary disabled:opacity-35" aria-label="Volana manaraka">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {DAYS_FR.map((d) => (
              <div key={d} className="flex h-8 items-center justify-center text-[11px] font-semibold text-muted">{d}</div>
            ))}
            {cells.map((cell, i) => {
              const iso = toISODate(cell.y, cell.m, cell.d);
              const selected = iso === current;
              const isToday = iso === toISODate(today.getFullYear(), today.getMonth(), today.getDate());
              const outOfRange = isDisabledDay(cell.y, cell.m, cell.d);
              return (
                <button
                  key={`${iso}-${i}`}
                  type="button"
                  disabled={outOfRange}
                  onClick={() => commit(iso)}
                  className={cn(
                    "flex h-9 w-full items-center justify-center rounded-lg text-sm tabular-nums transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                    cell.outside ? "text-muted/45" : "text-foreground",
                    !selected && !outOfRange && "hover:bg-primary-soft hover:text-primary-dark",
                    selected && "bg-primary-solid font-semibold text-on-primary shadow-[0_2px_8px_rgba(7,85,201,0.25)]",
                    isToday && !selected && "ring-1 ring-inset ring-primary/35 font-semibold text-primary-dark",
                    outOfRange && "cursor-not-allowed opacity-35",
                  )}
                >
                  {cell.d}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
            <button
              type="button"
              onClick={() => {
                const t = toISODate(today.getFullYear(), today.getMonth(), today.getDate());
                if (!isDisabledDay(today.getFullYear(), today.getMonth(), today.getDate())) commit(t);
                else { setView({ y: today.getFullYear(), m: today.getMonth() }); }
              }}
              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-primary hover:bg-primary-soft"
            >
              Anio
            </button>
            {current ? (
              <button type="button" onClick={() => commit("")} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-muted hover:bg-neutral-soft hover:text-heading">
                Fafana
              </button>
            ) : <span />}
          </div>
        </div>
      ) : null}
    </div>
  );
}
