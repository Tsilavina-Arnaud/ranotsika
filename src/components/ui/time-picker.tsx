"use client";

import * as React from "react";
import { Clock3, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

function pad(n: number) { return String(n).padStart(2, "0"); }
function parseTime(value?: string | null) {
  if (!value) return null;
  const m = /^(\d{2}):(\d{2})$/.exec(value);
  if (!m) return null;
  const h = Number(m[1]); const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return { h, min };
}

type TimePickerProps = {
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  id?: string;
  className?: string;
  placeholder?: string;
  minuteStep?: number;
  "aria-describedby"?: string;
};

export function TimePicker({
  name,
  value,
  defaultValue = "",
  onChange,
  required,
  disabled,
  id,
  className,
  placeholder = "--:--",
  minuteStep = 5,
  "aria-describedby": ariaDescribedBy,
}: TimePickerProps) {
  const isControlled = value !== undefined;
  const [internal, setInternal] = React.useState(defaultValue);
  const current = isControlled ? value : internal;
  const parsed = parseTime(current);
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const hourListRef = React.useRef<HTMLDivElement | null>(null);
  const minListRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!rootRef.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const h = parsed?.h ?? 6;
    const m = parsed?.min ?? 0;
    requestAnimationFrame(() => {
      hourListRef.current?.querySelector<HTMLElement>(`[data-h="${h}"]`)?.scrollIntoView({ block: "center" });
      const nearestMin = Math.round(m / minuteStep) * minuteStep % 60;
      minListRef.current?.querySelector<HTMLElement>(`[data-m="${nearestMin}"]`)?.scrollIntoView({ block: "center" });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function commit(next: string) {
    if (!isControlled) setInternal(next);
    onChange?.(next);
  }

  function setHour(h: number) {
    const m = parsed?.min ?? 0;
    commit(`${pad(h)}:${pad(m)}`);
  }
  function setMinute(m: number) {
    const h = parsed?.h ?? 0;
    commit(`${pad(h)}:${pad(m)}`);
  }

  const hours = Array.from({ length: 24 }, (_, i) => i);
  const minutes = Array.from({ length: Math.ceil(60 / minuteStep) }, (_, i) => (i * minuteStep) % 60);

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <input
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
        onClick={() => !disabled && setOpen((v) => !v)}
        className={cn(
          "group flex h-[52px] w-full items-center gap-3 rounded-xl border border-border bg-surface px-3 text-left text-sm shadow-[0_1px_2px_rgba(8,43,99,0.03)] transition-all hover:border-primary/40 focus:border-primary focus:outline-none focus:ring-3 focus:ring-primary/12 disabled:cursor-not-allowed disabled:bg-neutral-soft disabled:text-muted",
          open && "border-primary ring-3 ring-primary/12",
        )}
      >
        <span className={cn(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors",
          open || parsed ? "bg-primary-solid text-on-primary" : "bg-primary-soft text-primary-dark group-focus:bg-primary-solid group-focus:text-on-primary",
        )}>
          <Clock3 className="h-4 w-4" aria-hidden />
        </span>
        <span className={cn("min-w-0 flex-1 tabular-nums", parsed ? "font-semibold text-foreground" : "text-muted")}>
          {current || placeholder}
        </span>
        <ChevronDown className={cn("h-4 w-4 text-muted transition-transform", open && "rotate-180")} aria-hidden />
      </button>

      {open ? (
        <div role="dialog" aria-label="Misafidy ora" className="absolute z-50 mt-2 w-full min-w-[13rem] rounded-2xl border border-border bg-surface p-3 shadow-[0_16px_40px_rgba(8,43,99,0.16)]">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <p className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-wide text-muted">Ora</p>
              <div ref={hourListRef} className="max-h-52 overflow-auto rounded-xl border border-border bg-surface-alt/40 p-1 [scrollbar-width:thin]">
                {hours.map((h) => {
                  const active = parsed?.h === h;
                  return (
                    <button
                      key={h}
                      type="button"
                      data-h={h}
                      onClick={() => setHour(h)}
                      className={cn(
                        "flex w-full items-center justify-center rounded-lg px-2 py-1.5 text-sm tabular-nums transition-colors",
                        active ? "bg-primary-solid font-semibold text-on-primary" : "text-foreground hover:bg-primary-soft hover:text-primary-dark",
                      )}
                    >
                      {pad(h)}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <p className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-wide text-muted">Minitra</p>
              <div ref={minListRef} className="max-h-52 overflow-auto rounded-xl border border-border bg-surface-alt/40 p-1 [scrollbar-width:thin]">
                {minutes.map((m) => {
                  const active = parsed?.min === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      data-m={m}
                      onClick={() => setMinute(m)}
                      className={cn(
                        "flex w-full items-center justify-center rounded-lg px-2 py-1.5 text-sm tabular-nums transition-colors",
                        active ? "bg-primary-solid font-semibold text-on-primary" : "text-foreground hover:bg-primary-soft hover:text-primary-dark",
                      )}
                    >
                      {pad(m)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
            <button type="button" onClick={() => { const now = new Date(); commit(`${pad(now.getHours())}:${pad(now.getMinutes() - (now.getMinutes() % minuteStep))}`); setOpen(false); }} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-primary hover:bg-primary-soft">Ankehitriny</button>
            {current ? (
              <button type="button" onClick={() => { commit(""); setOpen(false); }} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-muted hover:bg-neutral-soft hover:text-heading">Fafana</button>
            ) : <span />}
          </div>
        </div>
      ) : null}
    </div>
  );
}
