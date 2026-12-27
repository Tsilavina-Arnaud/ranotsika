export const instant = false;

import { redirect } from "next/navigation";
import { DashboardShell, type DashboardNavItem } from "@/components/layout/dashboard-shell";
import { getSession } from "@/lib/auth";
import { getUnreadMessageCount, getUnreadNotificationCount } from "@/lib/realtime/notifications";

const nav: DashboardNavItem[] = [
  { href: "/app", label: "Fandraisana", icon: "dashboard" },
  { href: "/app/famandrihana-vaovao", label: "Hamandrika", icon: "reserve" },
  { href: "/app/famandrihanako", label: "Laharako", icon: "tickets" },
  { href: "/app/toerana-fakana-rano", label: "Toerana rano", icon: "water" },
  { href: "/app/hafatra", label: "Hafatra", icon: "mail" },
  { href: "/app/fampandrenesana", label: "Fampandrenesana", icon: "bell" },
  { href: "/app/kaontiko", label: "Kaontiko", icon: "user" },
  { href: "/app/kaonty/fiarovana", label: "Fiarovana", icon: "shield" },
];

export default async function UserLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "USER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/mpitantana");
  if (session.mustChangePassword) redirect("/ovaina-tenimiafina");
  const [unreadNotifications, unreadMessages] = await Promise.all([
    getUnreadNotificationCount(session.id),
    getUnreadMessageCount(session.id),
  ]);

  return (
    <DashboardShell
      nav={nav}
      roleLabel="Sehatra mpampiasa"
      user={{ fullName: session.fullName, phone: session.phone }}
      messagesHref="/app/hafatra"
      notificationsHref="/app/fampandrenesana"
      initialCounts={{ unreadNotifications, unreadMessages }}
    >
      {children}
    </DashboardShell>
  );
}
