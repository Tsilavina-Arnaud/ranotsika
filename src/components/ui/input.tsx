"use client";

import * as React from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { DatePicker } from "@/components/ui/date-picker";
import { TimePicker } from "@/components/ui/time-picker";
import { DateTimePicker } from "@/components/ui/datetime-picker";

const pickerTypes = ["date", "datetime-local", "time"] as const;

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, type = "text", disabled, ...props }, ref) {
    const innerRef = React.useRef<HTMLInputElement | null>(null);
    React.useImperativeHandle(ref, () => innerRef.current as HTMLInputElement);

    if ((pickerTypes as readonly string[]).includes(type)) {
      const { name, value, defaultValue, onChange, required, id, min, max, placeholder, ...rest } = props;
      const ariaDescribedBy = rest["aria-describedby"] as string | undefined;
      if (type === "date") {
        return (
          <DatePicker
            id={id}
            name={name}
            value={value as string | undefined}
            defaultValue={defaultValue as string | undefined}
            onChange={(next) => {
              if (onChange) {
                const target = { name, value: next } as unknown as EventTarget & HTMLInputElement;
                onChange({ target, currentTarget: target } as unknown as React.ChangeEvent<HTMLInputElement>);
              }
            }}
            min={typeof min === "string" ? min : undefined}
            max={typeof max === "string" ? max : undefined}
            required={required}
            disabled={disabled}
            className={className}
            placeholder={placeholder}
            aria-describedby={ariaDescribedBy}
          />
        );
      }

      if (type === "time") {
        return (
          <TimePicker
            id={id}
            name={name}
            value={value as string | undefined}
            defaultValue={defaultValue as string | undefined}
            onChange={(next) => {
              if (onChange) {
                const target = { name, value: next } as unknown as EventTarget & HTMLInputElement;
                onChange({ target, currentTarget: target } as unknown as React.ChangeEvent<HTMLInputElement>);
              }
            }}
            required={required}
            disabled={disabled}
            className={className}
            placeholder={placeholder}
            aria-describedby={ariaDescribedBy}
          />
        );
      }

      return (
        <DateTimePicker
          id={id}
          name={name}
          value={value as string | undefined}
          defaultValue={defaultValue as string | undefined}
          onChange={(next) => {
            if (onChange) {
              const target = { name, value: next } as unknown as EventTarget & HTMLInputElement;
              onChange({ target, currentTarget: target } as unknown as React.ChangeEvent<HTMLInputElement>);
            }
          }}
          min={typeof min === "string" ? min : undefined}
          max={typeof max === "string" ? max : undefined}
          required={required}
          disabled={disabled}
          className={className}
          placeholder={placeholder}
          aria-describedby={ariaDescribedBy}
        />
      );
    }

    return (
      <input
        ref={innerRef}
        type={type}
        disabled={disabled}
        className={cn(
          "h-11 w-full rounded-xl border border-border bg-surface px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(8,43,99,0.03)] transition-colors placeholder:text-muted hover:border-primary/40 focus:border-primary focus:outline-none focus:ring-3 focus:ring-primary/12 disabled:cursor-not-allowed disabled:bg-neutral-soft",
          className,
        )}
        {...props}
      />
    );
  },
);

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return (
      <textarea
        ref={ref}
        className={cn(
          "min-h-28 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus:ring-3 focus:ring-primary/12",
          className,
        )}
        {...props}
      />
    );
  },
);

type SelectOption = { value: string; label: string; disabled?: boolean };

function flattenOptions(children: React.ReactNode): SelectOption[] {
  const out: SelectOption[] = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement<{ value?: string | number; disabled?: boolean; children?: React.ReactNode }>(child)) return;
    if (typeof child.type === "string" && child.type === "option") {
      out.push({
        value: String(child.props.value ?? ""),
        label: String(child.props.children ?? ""),
        disabled: Boolean(child.props.disabled),
      });
    } else if (child.props.children) {
      out.push(...flattenOptions(child.props.children));
    }
  });
  return out;
}

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, children, value, defaultValue, onChange, name, disabled, required, id, ...props }, ref) {
    const options = React.useMemo(() => flattenOptions(children), [children]);
    const isControlled = value !== undefined;
    const [internal, setInternal] = React.useState(String(defaultValue ?? ""));
    const current = String(isControlled ? value : internal);
    const selected = options.find((o) => o.value === current) ?? options[0];
    const [open, setOpen] = React.useState(false);
    const [query, setQuery] = React.useState("");
    const rootRef = React.useRef<HTMLDivElement | null>(null);
    const searchRef = React.useRef<HTMLInputElement | null>(null);
    const hiddenRef = React.useRef<HTMLSelectElement | null>(null);
    const listboxId = React.useId();

    React.useImperativeHandle(ref, () => hiddenRef.current as HTMLSelectElement);

    React.useEffect(() => {
      if (!open) return;
      const onDown = (e: MouseEvent) => {
        if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
      };
      document.addEventListener("mousedown", onDown);
      return () => document.removeEventListener("mousedown", onDown);
    }, [open]);

    React.useEffect(() => {
      if (open) setTimeout(() => searchRef.current?.focus(), 0);
    }, [open]);

    const filtered = options.filter((o) => o.label.toLowerCase().includes(query.trim().toLowerCase()));

    function selectValue(next: string) {
      if (!isControlled) setInternal(next);
      if (onChange) {
        const target = { name, value: next } as unknown as EventTarget & HTMLSelectElement;
        onChange({ target, currentTarget: target } as unknown as React.ChangeEvent<HTMLSelectElement>);
      }
      // keep hidden select in sync for native form validation/submission
      if (hiddenRef.current) {
        hiddenRef.current.value = next;
        hiddenRef.current.dispatchEvent(new Event("change", { bubbles: true }));
      }
      setOpen(false);
    }

    return (
      <div ref={rootRef} data-select-root="true" className={cn("relative", className)}>
        <select ref={hiddenRef} name={name} value={current} onChange={() => {}} required={required} disabled={disabled} aria-hidden="true" tabIndex={-1} className="pointer-events-none absolute bottom-0 left-0 h-px w-px opacity-0">
          {options.map((o) => <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>)}
        </select>
        <button
          type="button"
          id={id}
          disabled={disabled}
          role="combobox"
          aria-haspopup="listbox"
          aria-controls={listboxId}
          aria-expanded={open}
          onClick={() => !disabled && setOpen((v) => { const next = !v; if (next) setQuery(""); return next; })}
          className={cn(
            "flex h-full min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3.5 text-left text-sm text-foreground focus:border-primary focus:outline-none focus:ring-3 focus:ring-primary/12 disabled:cursor-not-allowed disabled:bg-neutral-soft",
            !selected?.label && "text-muted",
          )}
          {...(props as React.ButtonHTMLAttributes<HTMLButtonElement>)}
        >
          <span className="truncate">{selected?.label || "Safidio..."}</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted" />
        </button>
        {open ? (
          <div className="absolute z-50 mt-1 w-full rounded-xl border border-border bg-surface p-2 shadow-lg">
            <div className="relative mb-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Karoka..."
                className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm outline-none focus:border-primary"
              />
            </div>
            <div id={listboxId} role="listbox" className="max-h-56 overflow-auto">
              {filtered.length === 0 ? (
                <div className="px-3 py-2 text-sm text-muted">Tsy misy valiny.</div>
              ) : filtered.map((o) => (
                <button
                  key={o.value || "__empty__"}
                  type="button"
                  role="option"
                  aria-selected={o.value === current}
                  disabled={o.disabled}
                  onClick={() => selectValue(o.value)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-primary/5 disabled:opacity-50",
                    o.value === current && "bg-primary/5 font-semibold text-primary",
                  )}
                >
                  <span className="truncate">{o.label}</span>
                  {o.value === current ? <Check className="h-4 w-4 shrink-0" /> : null}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    );
  },
);

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("mb-1.5 block text-sm font-semibold text-heading", className)} {...props} />;
}

export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const id = React.useId();
  const hintId = `${id}-hint`;

  const linkControl = (node: React.ReactNode, used: boolean): { node: React.ReactNode; used: boolean } => React.Children.toArray(node).reduce<{ node: React.ReactNode[]; used: boolean }>((acc, child) => {
    if (!React.isValidElement<Record<string, unknown>>(child)) return { ...acc, node: [...acc.node, child] };
    const props = child.props;
    const isControl = !acc.used
      && (child.type === Select || (typeof props.name === "string"
        && ("type" in props || "placeholder" in props || "required" in props || "inputMode" in props || "defaultValue" in props || "value" in props || "onChange" in props)));
    if (isControl) {
      return {
        node: [...acc.node, React.cloneElement(child, {
          id: props.id ?? id,
          "aria-describedby": error || hint ? hintId : props["aria-describedby"],
          "aria-invalid": error ? true : props["aria-invalid"],
        } as Record<string, unknown>)],
        used: true,
      };
    }
    if (props.children) {
      const nested = linkControl(props.children as React.ReactNode, acc.used);
      return {
        node: [...acc.node, React.cloneElement(child, { children: nested.node } as Record<string, unknown>)],
        used: nested.used,
      };
    }
    return { ...acc, node: [...acc.node, child] };
  }, { node: [], used });

  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      {linkControl(children, false).node}
      {error ? <p id={hintId} className="text-xs font-medium text-danger">{error}</p> : hint ? <p id={hintId} className="text-xs text-muted">{hint}</p> : null}
    </div>
  );
}
