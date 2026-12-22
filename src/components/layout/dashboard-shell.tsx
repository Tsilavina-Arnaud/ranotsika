"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Droplets,
  LayoutDashboard,
  MapPin,
  Menu,
  Settings,
  ShieldCheck,
  Store,
  Ticket,
  TicketPlus,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/brand/logo";
import { LogoutButton } from "@/components/logout-button";
import { cn } from "@/lib/utils";

const icons = {
  dashboard: LayoutDashboard,
  reserve: TicketPlus,
  tickets: Ticket,
  water: Droplets,
  bell: Bell,
  user: UserRound,
  shield: ShieldCheck,
  chart: BarChart3,
  store: Store,
  users: Users,
  settings: Settings,
  payment: CreditCard,
  queue: ClipboardList,
  check: CheckCircle2,
  map: MapPin,
};

export type DashboardIcon = keyof typeof icons;

export type DashboardNavItem = {
  href: string;
  label: string;
  icon: DashboardIcon;
};

export function DashboardShell({
  nav,
  user,
  roleLabel,
  children,
}: {
  nav: DashboardNavItem[];
  user: { fullName: string; phone: string };
  roleLabel: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const links = (
    <nav className="space-y-1">
      {nav.map((item) => {
        const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`));
        const Icon = icons[item.icon];
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors",
              active ? "bg-primary-soft text-primary-deep" : "text-slate-600 hover:bg-background hover:text-heading",
            )}
          >
            <Icon className={cn("h-4.5 w-4.5", active ? "text-primary" : "text-slate-400")} aria-hidden />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-white/95 backdrop-blur lg:hidden">
        <div className="flex h-16 items-center justify-between px-4">
          <Logo compact />
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-border text-heading"
            aria-label={open ? "Hanakatona ny sakafo" : "Hanokatra ny sakafo"}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {open ? <div className="border-t border-border px-4 py-4">{links}</div> : null}
      </header>

      <div className="mx-auto flex w-full max-w-[1400px]">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-border bg-white px-4 py-6 lg:flex">
          <Logo compact className="px-2" />
          <p className="mt-2 px-2 text-xs font-semibold uppercase tracking-[0.1em] text-muted">{roleLabel}</p>
          <div className="mt-8 flex-1">{links}</div>
          <div className="rounded-2xl border border-border bg-background p-3">
            <p className="truncate text-sm font-bold text-heading">{user.fullName}</p>
            <p className="mt-0.5 truncate text-xs text-muted">{user.phone}</p>
            <LogoutButton className="mt-3 w-full" />
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-4 border-b border-border bg-white px-5 py-4 lg:px-8">
            <div className="lg:hidden">
              <p className="text-sm font-bold text-heading">{user.fullName}</p>
              <p className="text-xs text-muted">{roleLabel}</p>
            </div>
            <div className="hidden lg:block">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">Sehatra RANOTSIKA</p>
              <p className="text-sm font-semibold text-heading">{roleLabel}</p>
            </div>
            <div className="lg:hidden"><LogoutButton /></div>
          </div>
          <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
