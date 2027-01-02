export const instant = false;

import { redirect } from "next/navigation";
import { DashboardShell, type DashboardNavItem } from "@/components/layout/dashboard-shell";
import { getSession } from "@/lib/auth";
import { getUnreadMessageCount, getUnreadNotificationCount } from "@/lib/realtime/notifications";

const nav: DashboardNavItem[] = [
  { href: "/mpitantana", label: "Tontonana", icon: "dashboard" },
  { href: "/mpitantana/filaharana", label: "Filaharana anio", icon: "queue" },
  { href: "/mpitantana/hafatra", label: "Hafatra", icon: "mail" },
  { href: "/mpitantana/fampandrenesana", label: "Fampandrenesana", icon: "bell" },
  { href: "/mpitantana/kaonty/fandoavana", label: "Fandoavana", icon: "payment" },
  { href: "/mpitantana/kaonty/fiarovana", label: "Fiarovana", icon: "shield" },
];

export default async function ManagerLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "MANAGER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/app");
  if (session.mustChangePassword) redirect("/ovaina-tenimiafina");
  const [unreadNotifications, unreadMessages] = await Promise.all([
    getUnreadNotificationCount(session.id),
    getUnreadMessageCount(session.id),
  ]);

  return (
    <DashboardShell
      nav={nav}
      roleLabel="Tompon’andraikitra"
      user={{ fullName: session.fullName, phone: session.phone }}
      messagesHref="/mpitantana/hafatra"
      notificationsHref="/mpitantana/fampandrenesana"
      initialCounts={{ unreadNotifications, unreadMessages }}
    >
      {children}
    </DashboardShell>
  );
}
