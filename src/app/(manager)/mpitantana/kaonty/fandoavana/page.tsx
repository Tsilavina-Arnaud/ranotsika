export const instant = false;

import { redirect } from "next/navigation";
import { Prisma, PaymentStatus } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PageHeader, StatCard } from "@/components/shared/page";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/feedback";
import { Pagination } from "@/components/ui/pagination";
import { Input, Select } from "@/components/ui/input";
import { buttonStyles } from "@/components/ui/button";
import { formatAriary, formatDateTimeMG } from "@/lib/format";
import { paymentMethodLabel, paymentStatusLabel } from "@/lib/labels";
import { ManagerReviewControls } from "../manager-review-controls";

const REVIEW_STATUSES: PaymentStatus[] = ["PENDING", "VERIFYING", "PENDING_REVIEW"];
const ALL_STATUSES = ["PENDING", "VERIFYING", "PENDING_REVIEW", "SUCCESS", "FAILED", "REJECTED", "EXPIRED", "CANCELLED"] as const;

export default async function ManagerPaymentsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string; pageSize?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "MANAGER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/app");

  const params = await searchParams;
  const q = (params.q || "").trim();
  const status = (ALL_STATUSES as readonly string[]).includes(params.status ?? "") ? (params.status as PaymentStatus) : undefined;
  const page = Math.max(1, Number(params.page || 1) || 1);
  const requestedSize = Number(params.pageSize || 25);
  const pageSize = [10, 25, 50].includes(requestedSize) ? requestedSize : 25;

  const links = await prisma.waterPointManager.findMany({ where: { userId: session.id }, select: { waterPointId: true } });
  const waterPointIds = links.map((link) => link.waterPointId);

  const where: Prisma.PaymentWhereInput = { waterPointId: { in: waterPointIds } };
  if (status) where.status = status;
  if (q) {
    where.OR = [
      { user: { fullName: { contains: q, mode: "insensitive" } } },
      { user: { phone: { contains: q } } },
      { externalReference: { contains: q, mode: "insensitive" } },
    ];
  }

  const [total, pendingCount, confirmedToday, rows] = await Promise.all([
    prisma.payment.count({ where }),
    prisma.payment.count({ where: { ...where, status: { in: REVIEW_STATUSES } } }),
    prisma.payment.aggregate({
      _sum: { amountAriary: true },
      where: { waterPointId: { in: waterPointIds }, status: { in: ["SUCCESS", "CONFIRMED"] }, reviewedAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
    }),
    prisma.payment.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { user: true, plan: true, waterPoint: true },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Fandoavana"
        description="Fandoavana mifandray amin'ity toerana ianao no ahafatra. Tsy azo voamarina ny fandoavana amikoana ianao."
        actions={<a href="/mpitantana" className={buttonStyles({ variant: "outline" })}>Miverina any Tontonana</a>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Mizara ao an'ity toerana ity" value={total} />
        <StatCard label="Miandry fanamarinana" value={pendingCount} tone="warning" />
        <StatCard label="Vola voamarina androany" value={formatAriary(confirmedToday._sum?.amountAriary ?? 0)} tone="success" />
      </div>

      <form className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-end" method="get">
        <Input name="q" defaultValue={q} placeholder="Anarana, telefaona na laharana" className="sm:max-w-sm" />
        <Select name="status" defaultValue={status ?? ""} className="sm:w-64">
          <option value="">Sata rehetra</option>
          {ALL_STATUSES.map((item) => <option key={item} value={item}>{paymentStatusLabel(item)}</option>)}
        </Select>
        <Select name="pageSize" defaultValue={String(pageSize)} className="sm:w-40">
          {[10, 25, 50].map((size) => <option key={size} value={size}>{size} laharana</option>)}
        </Select>
        <button type="submit" className={buttonStyles()}>Hitady</button>
      </form>

      {rows.length === 0 ? (
        <EmptyState title="Tsy misy fandoavana mifanaraka" description="Ovay ny fikarohana na ny sivana sokajy." />
      ) : (
        <div className="space-y-4">
          <div className="card-surface overflow-x-auto">
            <table className="min-w-[1000px] w-full text-left text-sm">
              <thead className="border-b bg-surface-alt text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-5 py-3">Daty</th>
                  <th className="px-5 py-3">Mpampiasa</th>
                  <th className="px-5 py-3">Toerana</th>
                  <th className="px-5 py-3">Drafitra</th>
                  <th className="px-5 py-3">Fandoavana</th>
                  <th className="px-5 py-3">Sata</th>
                  <th className="px-5 py-3">Fampitandremana</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((payment) => (
                  <tr key={payment.id} className="align-top">
                    <td className="px-5 py-4 text-muted">{formatDateTimeMG(payment.createdAt)}</td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-heading">{payment.user.fullName}</p>
                      <p className="text-xs text-muted">{payment.user.phone}</p>
                    </td>
                    <td className="px-5 py-4">{payment.waterPoint?.name ?? "Tsy voasoratra"}</td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-heading">{payment.plan.nameMg}</p>
                      <p className="text-xs text-muted">{formatAriary(payment.amountAriary)}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-heading">{paymentMethodLabel(payment.method)}</p>
                      <p className="text-xs text-muted">Laharana: {payment.externalReference || "-"}</p>
                      <p className="text-xs text-muted">Mpandefa: {payment.cashPointName || "-"}</p>
                      <p className="text-xs text-muted">Nalefa: {payment.transferDate ? formatDateTimeMG(payment.transferDate) : "-"}</p>
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={payment.status} />
                      {payment.reviewNote ? <p className="mt-1 text-xs text-muted">{payment.reviewNote}</p> : null}
                    </td>
                    <td className="px-5 py-4">
                      {REVIEW_STATUSES.includes(payment.status as (typeof REVIEW_STATUSES)[number]) ? (
                        <ManagerReviewControls paymentId={payment.id} />
                      ) : (
                        <span className="text-xs text-muted">Vita</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={safePage}
            totalPages={totalPages}
            total={total}
            pageSize={pageSize}
            basePath="/mpitantana/kaonty/fandoavana"
            searchParams={{ q, status: status ?? "", pageSize: String(pageSize) }}
          />
        </div>
      )}
    </div>
  );
}