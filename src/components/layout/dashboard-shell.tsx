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
  Mail,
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
import { ChatShortcut } from "@/components/realtime/chat-shortcut";
import { NotificationBell } from "@/components/realtime/notification-bell";
import { RealtimeProvider, useRealtime } from "@/components/realtime/realtime-provider";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import type { RealtimeCounts } from "@/lib/realtime/rooms";
import { cn } from "@/lib/utils";

export const dashboardIcons = {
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
  mail: Mail,
};

export type DashboardIcon = keyof typeof dashboardIcons;

export type DashboardNavItem = {
  href: string;
  label: string;
  icon: DashboardIcon;
};

function SidebarNav({
  nav,
  messagesHref,
  isActive,
  onNavigate,
}: {
  nav: DashboardNavItem[];
  messagesHref: string;
  isActive: (href: string) => boolean;
  onNavigate?: () => void;
}) {
  const { counts } = useRealtime();

  return (
    <nav className="space-y-1" aria-label="Fizarana amin’ny sisiny">
      {nav.map((item) => {
        const active = isActive(item.href);
        const Icon = dashboardIcons[item.icon];
        const showMessageBadge = item.href === messagesHref && counts.unreadMessages > 0;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors",
              active
                ? "bg-secondary text-on-secondary shadow-[0_2px_8px_rgba(0,0,0,0.16)]"
                : "text-sidebar-muted hover:bg-sidebar-surface hover:text-sidebar-foreground",
            )}
          >
            <Icon className={cn("h-4.5 w-4.5 shrink-0", active ? "text-on-secondary" : "text-secondary")} aria-hidden />
            {item.label}
            {showMessageBadge ? (
              <span
                aria-hidden="true"
                className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-on-danger"
              >
                {counts.unreadMessages > 99 ? "99+" : counts.unreadMessages}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

export function DashboardShell({
  nav,
  user,
  roleLabel,
  messagesHref,
  notificationsHref,
  initialCounts,
  children,
}: {
  nav: DashboardNavItem[];
  user: { fullName: string; phone: string };
  roleLabel: string;
  messagesHref: string;
  notificationsHref: string;
  initialCounts?: RealtimeCounts;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) =>
    pathname === href || (href !== "/admin" && href !== "/mpitantana" && href !== "/app" && pathname.startsWith(`${href}/`));

  const links = (onNavigate?: () => void) => (
    <SidebarNav nav={nav} messagesHref={messagesHref} isActive={isActive} onNavigate={onNavigate} />
  );

  return (
    <RealtimeProvider initialCounts={initialCounts}>
      <div className="flex min-h-dvh bg-background text-foreground">
        <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex">
          <div className="border-b border-sidebar-border px-5 py-5">
            <Logo light />
            <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-secondary">{roleLabel}</p>
          </div>
          <div className="mt-5 min-h-0 flex-1 overflow-y-auto px-3 pr-2">{links()}</div>
          <div className="mt-3 shrink-0 border-t border-sidebar-border p-4">
            <div className="mb-3 rounded-xl bg-sidebar-surface px-3.5 py-3">
              <p className="truncate text-sm font-bold text-sidebar-foreground">{user.fullName}</p>
              <p className="mt-0.5 truncate text-xs text-sidebar-muted">{user.phone}</p>
            </div>
            <LogoutButton className="w-full justify-center border-sidebar-border bg-sidebar-surface text-sidebar-foreground hover:bg-sidebar-border" />
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
            <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
              <div className="flex items-center gap-3 lg:hidden">
                <button
                  type="button"
                  onClick={() => setOpen((value) => !value)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-border text-heading"
                  aria-label={open ? "Hanakatona ny sakafo" : "Hanokatra ny sakafo"}
                  aria-expanded={open}
                >
                  {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
                <Logo compact />
              </div>
              <div className="hidden lg:block" aria-hidden />
              <div className="flex items-center gap-2">
                <ThemeToggle />
                <NotificationBell notificationsHref={notificationsHref} />
                <ChatShortcut href={messagesHref} />
              </div>
            </div>
            {open ? (
              <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-sidebar-border bg-sidebar px-4 py-4 text-sidebar-foreground lg:hidden">
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-secondary">{roleLabel}</p>
                {links(() => setOpen(false))}
                <div className="mt-4 border-t border-sidebar-border pt-4">
                  <p className="mb-3 truncate text-sm font-bold">{user.fullName}</p>
                  <LogoutButton className="w-full justify-center border-sidebar-border bg-sidebar-surface text-sidebar-foreground hover:bg-sidebar-border" />
                </div>
              </div>
            ) : null}
          </header>

          <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
        </div>
      </div>
    </RealtimeProvider>
  );
}
