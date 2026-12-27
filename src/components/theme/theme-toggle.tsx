"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const EVENT = "ranotsika-theme-change";

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  return () => window.removeEventListener(EVENT, callback);
}

function getSnapshot() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function getServerSnapshot() {
  return "light" as const;
}

export function ThemeToggle({ className }: { className?: string }) {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("ranotsika-theme", next);
    } catch {}
    window.dispatchEvent(new Event(EVENT));
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "dark" ? "Hiverina amin’ny fomba mazava" : "Hifindra amin’ny fomba maizina"}
      aria-pressed={theme === "dark"}
      title={theme === "dark" ? "Fomba mazava" : "Fomba maizina"}
      className={cn(
        "flex h-10 w-10 items-center justify-center rounded-xl border border-border text-heading transition-colors hover:bg-primary-soft hover:text-primary",
        className,
      )}
    >
      {theme === "dark" ? <Sun className="h-5 w-5 text-secondary" aria-hidden /> : <Moon className="h-5 w-5 text-primary" aria-hidden />}
    </button>
  );
}
