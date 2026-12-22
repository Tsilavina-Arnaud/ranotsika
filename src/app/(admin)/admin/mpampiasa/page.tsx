export const instant = false;

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/feedback";
import { PageHeader, StatCard } from "@/components/shared/page";
import { StatusBadge } from "@/components/shared/status";
import { buttonStyles } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/admin";
import { formatDateMG, serviceDayStart } from "@/lib/format";
import { ACTIVE_ENTRY_STATUSES } from "@/lib/queue";
import { Prisma, UserRole } from "@prisma/client";
import { UserControls } from "./user-controls";

const roles = ["USER", "MANAGER", "SUPER_ADMIN"] as const;

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string }>;
}) {
  await requireSuperAdmin();
  const params = await searchParams;
  const q = (params.q || "").trim();
  const role = roles.includes(params.role as (typeof roles)[number]) ? (params.role as UserRole) : undefined;
  const today = await serviceDayStart();

  const where: Prisma.UserWhereInput = {};
  if (role) where.role = role;
  if (q) {
    where.OR = [
      { fullName: { contains: q, mode: "insensitive" } },
      { phone: { contains: q } },
      { fokontany: { contains: q, mode: "insensitive" } },
      { neighborhood: { contains: q, mode: "insensitive" } },
    ];
  }

  const [users, plans, total, activeUsers, suspendedUsers] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        subscriptions: { where: { status: "ACTIVE" }, include: { plan: true }, take: 1, orderBy: { createdAt: "desc" } },
        queueEntries: {
          where: { status: { in: ACTIVE_ENTRY_STATUSES }, queue: { queueDate: today } },
          take: 1,
          select: { ticketCode: true },
          orderBy: { ticketNumber: "asc" },
        },
      },
    }),
    prisma.subscriptionPlan.findMany({ where: { isActive: true }, orderBy: { priceAriary: "asc" } }),
    prisma.user.count(),
    prisma.user.count({ where: { status: "ACTIVE" } }),
    prisma.user.count({ where: { status: "SUSPENDED" } }),
  ]);

  const planOptions = plans.map((plan) => ({ code: plan.code, name: plan.nameMg }));

  return (
    <div className="space-y-8">
      <PageHeader
        title="Mpampiasa sy andraikitra"
        description="Hitan'ny mpampiasa rehetra, andraikitra, sata ary famandrihana. Ny famandrihana nomen'ny mpitantana ambony dia tsy mila fandoavana."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Kaonty rehetra" value={total} />
        <StatCard label="Mavitrika" value={activeUsers} tone="success" />
        <StatCard label="Natsahatra" value={suspendedUsers} tone="danger" />
      </div>

      <form className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center" method="get">
        <Input name="q" defaultValue={q} placeholder="Anarana, telefaona na fokontany" className="sm:max-w-sm" />
        <Select name="role" defaultValue={role ?? ""} className="sm:w-56">
          <option value="">Andraikitra rehetra</option>
          <option value="USER">Mpampiasa</option>
          <option value="MANAGER">Tompon&apos;andraikitra</option>
          <option value="SUPER_ADMIN">mpitantana ambony</option>
        </Select>
        <button type="submit" className={buttonStyles({ size: "md" })}>Hitady</button>
      </form>

      {users.length === 0 ? (
        <EmptyState title="Tsy misy mpampiasa mifanaraka" description="Ovay ny fikarohana na ny sivana andraikitra." />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="min-w-[1040px] w-full text-left text-sm">
            <thead className="border-b bg-surface-alt text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3">Mpampiasa</th>
                <th className="px-5 py-3">Andraikitra</th>
                <th className="px-5 py-3">Sata</th>
                <th className="px-5 py-3">Famandrihana</th>
                <th className="px-5 py-3">Laharana anio</th>
                <th className="px-5 py-3">Hetsika</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((user) => {
                const subscription = user.subscriptions[0];
                const ticket = user.queueEntries[0];
                return (
                  <tr key={user.id} className="align-top">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-heading">{user.fullName}</p>
                      <p className="text-xs text-muted">{user.phone}</p>
                      <p className="text-xs text-muted">{user.fokontany || "-"}{user.neighborhood ? ` • ${user.neighborhood}` : ""}</p>
                      <p className="text-xs text-muted">Nisoratra: {formatDateMG(user.createdAt)}</p>
                    </td>
                    <td className="px-5 py-4">
                      <Badge variant={user.role === "SUPER_ADMIN" ? "accent" : user.role === "MANAGER" ? "info" : "neutral"}>
                        {user.role === "SUPER_ADMIN" ? "mpitantana ambony" : user.role === "MANAGER" ? "Tompon'andraikitra" : "Mpampiasa"}
                      </Badge>
                    </td>
                    <td className="px-5 py-4"><StatusBadge status={user.status} /></td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-heading">{subscription?.plan.nameMg ?? "Tsy misy"}</p>
                      <p className="text-xs text-muted">{subscription?.endsAt ? `Hatramin'ny ${formatDateMG(subscription.endsAt)}` : "Famandrihana maimaim-poana"}</p>
                      <p className="text-xs text-muted">Sisa: {subscription?.remainingReservations == null ? "Tsy voafetra" : subscription.remainingReservations}</p>
                    </td>
                    <td className="px-5 py-4">
                      {ticket ? <span className="font-bold text-primary-deep">{ticket.ticketCode}</span> : <span className="text-muted">-</span>}
                    </td>
                    <td className="px-5 py-4">
                      <UserControls
                        userId={user.id}
                        role={user.role}
                        status={user.status}
                        planCode={subscription?.plan.code}
                        plans={planOptions}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
