"use client";

import * as React from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3 } from "lucide-react";
import { cn } from "@/lib/utils";

const MONTHS_FR = ["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];
const DAYS_FR = ["Lu","Ma","Me","Je","Ve","Sa","Di"];
function pad(n: number) { return String(n).padStart(2, "0"); }
function toISODate(y: number, m: number, d: number) { return `${y}-${pad(m + 1)}-${pad(d)}`; }
function parseValue(value?: string | null) {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!m) return null;
  const y = Number(m[1]); const mo = Number(m[2]) - 1; const d = Number(m[3]); const h = Number(m[4]); const mi = Number(m[5]);
  const date = new Date(y, mo, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo || date.getDate() !== d) return null;
  if (h > 23 || mi > 59) return null;
  return { y, m: mo, d, h, mi };
}
function formatDisplay(v: string) {
  const p = parseValue(v); if (!p) return "";
  return `${pad(p.d)}/${pad(p.m + 1)}/${p.y} ${pad(p.h)}:${pad(p.mi)}`;
}
function daysInMonth(y: number, m: number) { return new Date(y, m + 1, 0).getDate(); }
function mondayIndex(y: number, m: number) { return (new Date(y, m, 1).getDay() + 6) % 7; }
function clampMonth(y: number, m: number) { while (m < 0) { y--; m += 12; } while (m > 11) { y++; m -= 12; } return { y, m }; }

type Props = {
  name?: string; value?: string; defaultValue?: string; onChange?: (v: string) => void;
  min?: string; max?: string; required?: boolean; disabled?: boolean; id?: string; className?: string; placeholder?: string;
  "aria-describedby"?: string; "aria-invalid"?: boolean | "true" | "false";
};

export function DateTimePicker({ name, value, defaultValue = "", onChange, min, max, required, disabled, id, className, placeholder = "jj/mm/aaaa --:--", "aria-describedby": ariaDescribedBy }: Props) {
  const isControlled = value !== undefined;
  const [internal, setInternal] = React.useState(defaultValue);
  const current = isControlled ? (value as string) : internal;
  const parsed = parseValue(current);
  const today = new Date();
  const [view, setView] = React.useState<{y:number;m:number}>({ y: (parsed?.y ?? today.getFullYear()), m: (parsed?.m ?? today.getMonth()) });
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!rootRef.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown); document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  function commit(next: string) { if (!isControlled) setInternal(next); onChange?.(next); }
  function openPicker() {
    if (disabled) return;
    const base = parseValue(current) ?? { y: today.getFullYear(), m: today.getMonth(), d: today.getDate(), h: 8, mi: 0 };
    setView({ y: base.y, m: base.m });
    setOpen(true);
  }

  const total = daysInMonth(view.y, view.m);
  const offset = mondayIndex(view.y, view.m);
  const cells: Array<{y:number;m:number;d:number;outside:boolean}> = [];
  const prev = clampMonth(view.y, view.m - 1); const prevTotal = daysInMonth(prev.y, prev.m);
  for (let i = offset - 1; i >= 0; i--) cells.push({ y: prev.y, m: prev.m, d: prevTotal - i, outside: true });
  for (let d = 1; d <= total; d++) cells.push({ y: view.y, m: view.m, d, outside: false });
  const next = clampMonth(view.y, view.m + 1);
  for (let d = 1; cells.length % 7 !== 0; d++) cells.push({ y: next.y, m: next.m, d, outside: true });

  const minP = parseValue(min); const maxP = parseValue(max);
  function isDisabledDay(y:number,m:number,d:number) {
    const iso = toISODate(y,m,d);
    if (min && iso < min.slice(0,10)) return true;
    if (max && iso > max.slice(0,10)) return true;
    return false;
  }
  function setDate(y:number,m:number,d:number) {
    const h = parsed?.h ?? 8; const mi = parsed?.mi ?? 0;
    commit(`${toISODate(y,m,d)}T${pad(h)}:${pad(mi)}`);
  }
  function setTime(h:number, mi:number) {
    const base = parsed ?? { y: today.getFullYear(), m: today.getMonth(), d: today.getDate(), h: 8, mi: 0 };
    commit(`${toISODate(base.y, base.m, base.d)}T${pad(h)}:${pad(mi)}`);
  }
  const display = formatDisplay(current);
  const hours = Array.from({length:24},(_,i)=>i);
  const minutes = Array.from({length:12},(_,i)=>i*5);

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <input tabIndex={-1} aria-hidden="true" className="pointer-events-none absolute bottom-0 left-0 h-px w-px opacity-0" name={name} value={current} onChange={() => {}} required={required} disabled={disabled} />
      <button type="button" id={id} disabled={disabled} aria-haspopup="dialog" aria-expanded={open} aria-describedby={ariaDescribedBy}
        onClick={() => (open ? setOpen(false) : openPicker())}
        className={cn("group flex h-[52px] w-full items-center gap-3 rounded-xl border border-border bg-surface px-3 text-left text-sm shadow-[0_1px_2px_rgba(8,43,99,0.03)] transition-all hover:border-primary/40 focus:border-primary focus:outline-none focus:ring-3 focus:ring-primary/12 disabled:cursor-not-allowed disabled:bg-neutral-soft disabled:text-muted", open && "border-primary ring-3 ring-primary/12")}>
        <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors", open || display ? "bg-primary-solid text-on-primary" : "bg-primary-soft text-primary-dark group-focus:bg-primary-solid group-focus:text-on-primary")}>
          <CalendarDays className="h-4 w-4" aria-hidden />
        </span>
        <span className={cn("min-w-0 flex-1 truncate tabular-nums", display ? "font-semibold text-foreground" : "text-muted")}>{display || placeholder}</span>
      </button>
      {open ? (
        <div role="dialog" aria-label="Misafidy daty sy ora" className="absolute z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-border bg-surface p-3 shadow-[0_16px_40px_rgba(8,43,99,0.16)]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <button type="button" disabled={!!(minP && view.y <= minP.y && view.m <= minP.m)} onClick={() => setView(v=>clampMonth(v.y,v.m-1))} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-primary-soft hover:text-primary disabled:opacity-35" aria-label="Volana teo aloha"><ChevronLeft className="h-4 w-4" /></button>
            <div className="text-sm font-bold text-heading">{MONTHS_FR[view.m]} {view.y}</div>
            <button type="button" disabled={!!(maxP && view.y >= maxP.y && view.m >= maxP.m)} onClick={() => setView(v=>clampMonth(v.y,v.m+1))} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-primary-soft hover:text-primary disabled:opacity-35" aria-label="Volana manaraka"><ChevronRight className="h-4 w-4" /></button>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {DAYS_FR.map((d)=>(<div key={d} className="flex h-8 items-center justify-center text-[11px] font-semibold text-muted">{d}</div>))}
            {cells.map((cell,i)=>{
              const iso = toISODate(cell.y,cell.m,cell.d);
              const selected = iso === current.slice(0,10);
              const isToday = iso === toISODate(today.getFullYear(),today.getMonth(),today.getDate());
              const out = isDisabledDay(cell.y,cell.m,cell.d);
              return (<button key={`${iso}-${i}`} type="button" disabled={out} onClick={()=>setDate(cell.y,cell.m,cell.d)}
                className={cn("flex h-9 w-full items-center justify-center rounded-lg text-sm tabular-nums transition-colors", cell.outside?"text-muted/45":"text-foreground", !selected && !out && "hover:bg-primary-soft hover:text-primary-dark", selected && "bg-primary-solid font-semibold text-on-primary shadow-[0_2px_8px_rgba(7,85,201,0.25)]", isToday && !selected && "ring-1 ring-inset ring-primary/35 font-semibold text-primary-dark", out && "cursor-not-allowed opacity-35")}>{cell.d}</button>);
            })}
          </div>
          <div className="mt-3 flex items-center gap-2 border-t border-border pt-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-soft text-primary-dark"><Clock3 className="h-4 w-4" aria-hidden /></span>
            <label className="sr-only" htmlFor={id ? `${id}-hour` : undefined}>Ora</label>
            <select id={id ? `${id}-hour` : undefined} value={parsed?.h ?? 8} onChange={(e)=>setTime(Number(e.target.value), parsed?.mi ?? 0)} className="h-9 flex-1 rounded-lg border border-border bg-surface px-2 text-sm font-semibold tabular-nums text-foreground focus:border-primary focus:outline-none">
              {hours.map(h=><option key={h} value={h}>{pad(h)}</option>)}
            </select>
            <span className="font-semibold text-muted">:</span>
            <label className="sr-only" htmlFor={id ? `${id}-minute` : undefined}>Minitra</label>
            <select id={id ? `${id}-minute` : undefined} value={parsed?.mi ?? 0} onChange={(e)=>setTime(parsed?.h ?? 8, Number(e.target.value))} className="h-9 flex-1 rounded-lg border border-border bg-surface px-2 text-sm font-semibold tabular-nums text-foreground focus:border-primary focus:outline-none">
              {minutes.map(m=><option key={m} value={m}>{pad(m)}</option>)}
            </select>
            <button type="button" onClick={()=>setOpen(false)} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-primary hover:bg-primary-soft">OK</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
