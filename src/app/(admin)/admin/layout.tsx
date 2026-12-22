export const instant = false;

import { redirect } from "next/navigation";
import { DashboardShell, type DashboardNavItem } from "@/components/layout/dashboard-shell";
import { requireSuperAdmin } from "@/lib/admin";

const nav: DashboardNavItem[] = [
  { href: "/admin", label: "Tontonana", icon: "dashboard" },
  { href: "/admin/toerana-rano", label: "Toerana rano", icon: "water" },
  { href: "/admin/mpampiasa", label: "Mpampiasa", icon: "users" },
  { href: "/admin/famandrihana", label: "Famandrihana", icon: "tickets" },
  { href: "/admin/fandoavana", label: "Fandoavana", icon: "payment" },
  { href: "/admin/kaonty", label: "Kaonty & rafitra", icon: "settings" },
  { href: "/admin/journal", label: "Firaketana", icon: "chart" },
  { href: "/admin/kaonty/fiarovana", label: "Fiarovana", icon: "shield" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireSuperAdmin();
  if (admin.mustChangePassword) redirect("/ovaina-tenimiafina");

  return (
    <DashboardShell
      nav={nav}
      roleLabel="mpitantana ambony"
      user={{ fullName: admin.fullName, phone: admin.phone }}
    >
      {children}
    </DashboardShell>
  );
}
