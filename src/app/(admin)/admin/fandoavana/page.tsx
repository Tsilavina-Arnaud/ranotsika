export const instant = false;

import { EmptyState } from "@/components/ui/feedback";
import { Pagination } from "@/components/ui/pagination";
import { PageHeader, StatCard } from "@/components/shared/page";
import { StatusBadge, STATUS_LABELS } from "@/components/shared/status";
import { buttonStyles } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/admin";
import { formatAriary, formatDateTimeMG } from "@/lib/format";
import { Prisma, PaymentStatus } from "@prisma/client";
import { ReviewPaymentControls } from "./review-controls";

const statuses = ["PENDING", "PROCESSING", "PENDING_REVIEW", "SUCCESS", "FAILED", "EXPIRED", "CANCELLED", "VERIFYING", "CONFIRMED", "REJECTED", "REFUNDED"] as const;

const methods: Record<string, string> = {
  MVOLA: "MVola",
  AIRTEL_MONEY: "Airtel Money",
  ORANGE_MONEY: "Orange Money",
  MANUAL_TRANSFER: "Famindrana tanana",
  MANUAL_ADMIN: "Nampidirin'ny mpitantana ambony",
};

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  await requireSuperAdmin();
  const params = await searchParams;
  const q = (params.q || "").trim();
  const status = statuses.includes(params.status as (typeof statuses)[number])
    ? (params.status as PaymentStatus)
    : undefined;
  const currentPage = Math.max(1, Number(params.page) || 1);
  const perPage = 25;

  const where: Prisma.PaymentWhereInput = {};
  if (status) where.status = status;
  if (q) {
    where.OR = [
      { user: { fullName: { contains: q, mode: "insensitive" } } },
      { user: { phone: { contains: q } } },
      { externalReference: { contains: q, mode: "insensitive" } },
    ];
  }

  const [payments, total, pending, confirmed, rejected, confirmedSum] = await Promise.all([
    prisma.payment.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * perPage,
      take: perPage,
      include: { user: true, plan: true, reviewedBy: true, waterPoint: true },
    }),
    prisma.payment.count({ where }),
    prisma.payment.count({ where: { status: { in: ["PENDING", "VERIFYING", "PENDING_REVIEW"] } } }),
    prisma.payment.count({ where: { status: { in: ["CONFIRMED", "SUCCESS"] } } }),
    prisma.payment.count({ where: { status: { in: ["REJECTED", "FAILED"] } } }),
    prisma.payment.aggregate({ _sum: { amountAriary: true }, where: { status: { in: ["CONFIRMED", "SUCCESS"] } } }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  return (
    <div className="space-y-8">
      <PageHeader
        title="Fandoavana Mobile Money"
        description="Hamarino amin'ny tanana ny famindrana ary omeo famandrihana rehefa voamarina."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Fandoavana rehetra" value={total} />
        <StatCard label="Miandry fanamarinana" value={pending} tone="warning" />
        <StatCard label="Voamarina" value={confirmed} tone="success" />
        <StatCard label="Nolavina" value={rejected} tone="danger" />
        <StatCard label="Vola voamarina" value={formatAriary(confirmedSum._sum.amountAriary ?? 0)} tone="success" />
      </div>

      <form className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center" method="get">
        <Input name="q" defaultValue={q} placeholder="Anarana, telefaona na laharan'ny famindrana" className="sm:max-w-sm" />
        <Select name="status" defaultValue={status ?? ""} className="sm:w-56">
          <option value="">Sata rehetra</option>
          {statuses.map((item) => (
            <option key={item} value={item}>{STATUS_LABELS[item]}</option>
          ))}
        </Select>
        <button type="submit" className={buttonStyles({ size: "md" })}>Hitady</button>
      </form>

      {payments.length === 0 ? (
        <EmptyState title="Tsy misy fandoavana mifanaraka" description="Ovay ny fikarohana na ny sivana sata." />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="min-w-[1100px] w-full text-left text-sm">
            <thead className="border-b bg-surface-alt text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3">Daty</th>
                <th className="px-5 py-3">Mpampiasa</th>
                <th className="px-5 py-3">Drafitra</th>
                <th className="px-5 py-3">Famindrana</th>
                <th className="px-5 py-3">Sata</th>
                <th className="px-5 py-3">Hetsika</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {payments.map((payment) => (
                <tr key={payment.id} className="align-top">
                  <td className="px-5 py-4 text-muted">{formatDateTimeMG(payment.createdAt)}</td>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-heading">{payment.user.fullName}</p>
                    <p className="text-xs text-muted">{payment.user.phone}</p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-heading">{payment.plan.nameMg}</p>
                    <p className="text-xs text-muted">{formatAriary(payment.amountAriary)}</p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-medium text-heading">{methods[payment.method] ?? payment.method}</p>
                    <p className="text-xs text-muted">Laharana: {payment.externalReference || "-"}</p>
                    <p className="text-xs text-muted">Nalefa avy: {payment.senderPhone || "-"}</p>
                    {payment.transferDate ? <p className="text-xs text-muted">Nalefa: {formatDateTimeMG(payment.transferDate)}</p> : null}
                    {payment.waterPoint ? <p className="text-xs text-muted">Toerana: {payment.waterPoint.name}</p> : null}
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={payment.status} />
                    {payment.reviewedBy ? <p className="mt-1 text-xs text-muted">{payment.reviewedBy.fullName}</p> : null}
                    {payment.reviewNote ? <p className="text-xs text-muted">{payment.reviewNote}</p> : null}
                  </td>
                  <td className="px-5 py-4">
                    {["PENDING", "VERIFYING", "PENDING_REVIEW"].includes(payment.status) ? (
                      <ReviewPaymentControls paymentId={payment.id} />
                    ) : (
                      <span className="text-xs text-muted">Vita</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination page={currentPage} totalPages={totalPages} total={total} pageSize={perPage} basePath="/admin/fandoavana" searchParams={{ q, status }} />
        </div>
      )}
    </div>
  );
}
