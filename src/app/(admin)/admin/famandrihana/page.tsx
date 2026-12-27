export const instant = false;

import { Pagination } from "@/components/ui/pagination";
import { EmptyState } from "@/components/ui/feedback";
import { PageHeader, StatCard } from "@/components/shared/page";
import { StatusBadge } from "@/components/shared/status";
import { buttonStyles } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { prisma } from "@/lib/prisma";
import { subscriptionValidity } from "@/lib/subscriptions";
import { requireSuperAdmin } from "@/lib/admin";
import { formatAriary, formatDateMG } from "@/lib/format";
import { Prisma, SubscriptionStatus } from "@prisma/client";

const statuses = ["ACTIVE", "PENDING", "EXPIRED", "CANCELED"] as const;

export default async function AdminSubscriptionsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  await requireSuperAdmin();
  const params = await searchParams;
  const q = (params.q || "").trim();
  const status = statuses.includes(params.status as (typeof statuses)[number])
    ? (params.status as SubscriptionStatus)
    : undefined;
  const currentPage = Math.max(1, Number(params.page) || 1);
  const perPage = 25;

  const where: Prisma.SubscriptionWhereInput = {};
  if (status) where.status = status;
  if (q) {
    where.OR = [
      { user: { fullName: { contains: q, mode: "insensitive" } } },
      { user: { phone: { contains: q } } },
      { plan: { nameMg: { contains: q, mode: "insensitive" } } },
    ];
  }

  const [subscriptions, total, active, pending, expired] = await Promise.all([
    prisma.subscription.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * perPage,
      take: perPage,
      include: { user: true, plan: true, assignedBy: true },
    }),
    prisma.subscription.count({ where }),
    prisma.subscription.count({ where: { status: "ACTIVE" } }),
    prisma.subscription.count({ where: { status: "PENDING" } }),
    prisma.subscription.count({ where: { status: "EXPIRED" } }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return (
    <div className="space-y-8">
      <PageHeader
        title="Famandrihana"
        description="Tantaran'ny famandrihana rehetra, na avy amin'ny fandoavana na nomen'ny mpitantana ambony."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Famandrihana rehetra" value={total} />
        <StatCard label="Mavitrika" value={active} tone="success" />
        <StatCard label="Miandry" value={pending} tone="warning" />
        <StatCard label="Lany daty" value={expired} tone="danger" />
      </div>

      <form className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center" method="get">
        <Input name="q" defaultValue={q} placeholder="Anarana, telefaona na drafitra" className="sm:max-w-sm" />
        <Select name="status" defaultValue={status ?? ""} className="sm:w-56">
          <option value="">Sata rehetra</option>
          <option value="ACTIVE">Mavitrika</option>
          <option value="PENDING">Miandry</option>
          <option value="EXPIRED">Lany daty</option>
          <option value="CANCELED">Najanona</option>
        </Select>
        <button type="submit" className={buttonStyles({ size: "md" })}>Hitady</button>
      </form>

      {subscriptions.length === 0 ? (
        <EmptyState title="Tsy misy famandrihana mifanaraka" description="Ovay ny fikarohana na ny sivana sata." />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="min-w-[1000px] w-full text-left text-sm">
            <thead className="border-b bg-surface-alt text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3">Mpampiasa</th>
                <th className="px-5 py-3">Drafitra</th>
                <th className="px-5 py-3">Vola</th>
                <th className="px-5 py-3">Sata</th>
                <th className="px-5 py-3">Faharetana</th>
                <th className="px-5 py-3">Sisa</th>
                <th className="px-5 py-3">Nomena</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {subscriptions.map((subscription) => (
                <tr key={subscription.id} className="align-top">
                  <td className="px-5 py-4">
                    <p className="font-semibold text-heading">{subscription.user.fullName}</p>
                    <p className="text-xs text-muted">{subscription.user.phone}</p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-heading">{subscription.plan.nameMg}</p>
                  </td>
                  <td className="px-5 py-4 text-muted">{formatAriary(subscription.plan.priceAriary)}</td>
                  <td className="px-5 py-4"><StatusBadge status={subscription.status} /></td>
                  <td className="px-5 py-4">
                    <p className="text-muted">{formatDateMG(subscription.startsAt)}</p>
                    <p className="text-xs text-muted">{subscriptionValidity(subscription.endsAt)}</p>
                  </td>
                  <td className="px-5 py-4 text-muted">
                    {subscription.remainingReservations == null ? "Tsy voafetra" : subscription.remainingReservations}
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-muted">{subscription.assignedBy?.fullName ?? "Fandoavana"}</p>
                    {subscription.notes ? <p className="text-xs text-muted">{subscription.notes}</p> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination page={currentPage} totalPages={totalPages} total={total} pageSize={perPage} basePath="/admin/famandrihana" searchParams={{ q, status }} />
        </div>
      )}
    </div>
  );
}
