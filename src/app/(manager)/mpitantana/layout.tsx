export const instant = false;

import { redirect } from "next/navigation";
import { DashboardShell, type DashboardNavItem } from "@/components/layout/dashboard-shell";
import { getSession } from "@/lib/auth";

const nav: DashboardNavItem[] = [
  { href: "/mpitantana", label: "Tontonana", icon: "dashboard" },
  { href: "/mpitantana/filaharana", label: "Filaharana anio", icon: "queue" },
  { href: "/mpitantana/kaonty/fiarovana", label: "Fiarovana", icon: "shield" },
];

export default async function ManagerLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "MANAGER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/app");
  if (session.mustChangePassword) redirect("/ovaina-tenimiafina");

  return (
    <DashboardShell
      nav={nav}
      roleLabel="Tompon&apos;andraikitra"
      user={{ fullName: session.fullName, phone: session.phone }}
    >
      {children}
    </DashboardShell>
  );
}
