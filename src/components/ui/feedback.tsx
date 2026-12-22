import * as React from "react";
import { Inbox } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonStyles } from "./button";
import Link from "next/link";

export function EmptyState({
  title = "Tsy misy angona",
  description,
  action,
  href,
  className,
}: {
  title?: string;
  description?: string;
  action?: string;
  href?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-white px-6 py-14 text-center", className)}>
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
        <Inbox className="h-5 w-5" aria-hidden />
      </span>
      <h3 className="mt-4 text-base font-bold text-heading">{title}</h3>
      {description ? <p className="mt-1.5 max-w-sm text-sm leading-6 text-muted">{description}</p> : null}
      {action && href ? (
        <Link href={href} className={cn(buttonStyles({ variant: "outline", size: "sm" }), "mt-5")}>
          {action}
        </Link>
      ) : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-[#e6edf6]", className)} aria-hidden />;
}

export function Alert({
  variant = "info",
  title,
  children,
}: {
  variant?: "info" | "success" | "warning" | "danger";
  title?: string;
  children: React.ReactNode;
}) {
  const styles = {
    info: "border-primary/20 bg-primary-soft text-primary-deep",
    success: "border-success/20 bg-success-soft text-success",
    warning: "border-[#f0d6a8] bg-warning-soft text-warning",
    danger: "border-[#f2c3c7] bg-danger-soft text-danger",
  }[variant];
  return (
    <div className={`rounded-xl border px-4 py-3 text-sm leading-6 ${styles}`} role={variant === "danger" ? "alert" : "status"}>
      {title ? <p className="font-bold">{title}</p> : null}
      <div className={title ? "mt-0.5" : undefined}>{children}</div>
    </div>
  );
}
