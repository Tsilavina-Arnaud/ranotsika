export const instant = false;

import { redirect } from "next/navigation";
import { DashboardShell, type DashboardNavItem } from "@/components/layout/dashboard-shell";
import { requireSuperAdmin } from "@/lib/admin";
import { getUnreadMessageCount, getUnreadNotificationCount } from "@/lib/realtime/notifications";

const nav: DashboardNavItem[] = [
  { href: "/admin", label: "Tontonana", icon: "dashboard" },
  { href: "/admin/toerana-rano", label: "Toerana rano", icon: "water" },
  { href: "/admin/mpampiasa", label: "Mpampiasa", icon: "users" },
  { href: "/admin/famandrihana", label: "Famandrihana", icon: "tickets" },
  { href: "/admin/fandoavana", label: "Fandoavana", icon: "payment" },
  { href: "/admin/hafatra", label: "Hafatra", icon: "mail" },
  { href: "/admin/fampandrenesana", label: "Fampandrenesana", icon: "bell" },
  { href: "/admin/kaonty", label: "Kaonty & rafitra", icon: "settings" },
  { href: "/admin/kaonty/hafatra", label: "Hafatra mpanao", icon: "mail" },
  { href: "/admin/analitika", label: "Analitika", icon: "chart" },
  { href: "/admin/journal", label: "Firaketana", icon: "chart" },
  { href: "/admin/kaonty/fiarovana", label: "Fiarovana", icon: "shield" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireSuperAdmin();
  if (admin.mustChangePassword) redirect("/ovaina-tenimiafina");
  const [unreadNotifications, unreadMessages] = await Promise.all([
    getUnreadNotificationCount(admin.id),
    getUnreadMessageCount(admin.id),
  ]);

  return (
    <DashboardShell
      nav={nav}
      roleLabel="mpitantana ambony"
      user={{ fullName: admin.fullName, phone: admin.phone }}
      messagesHref="/admin/hafatra"
      notificationsHref="/admin/fampandrenesana"
      initialCounts={{ unreadNotifications, unreadMessages }}
    >
      {children}
    </DashboardShell>
  );
}
