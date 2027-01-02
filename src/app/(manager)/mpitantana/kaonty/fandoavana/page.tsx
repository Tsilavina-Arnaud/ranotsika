export const instant = false;

import Link from "next/link";
import { redirect } from "next/navigation";
import { RotateCcw, Search } from "lucide-react";
import { Prisma, PaymentStatus } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getManagedWaterPoints } from "@/lib/manager-scope";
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
const BASE_PATH = "/mpitantana/kaonty/fandoavana";
const PAGE_SIZES = [10, 25, 50] as const;

export default async function ManagerPaymentsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; wp?: string; page?: string; pageSize?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "MANAGER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/app");

  const managed = await getManagedWaterPoints(session.id);
  const waterPointIds = managed.map((link) => link.waterPointId);
  const params = await searchParams;
  const q = (params.q || "").trim();
  const status = (ALL_STATUSES as readonly string[]).includes(params.status ?? "") ? (params.status as PaymentStatus) : "";
  const wp = waterPointIds.includes(params.wp ?? "") ? params.wp! : "";
  const requestedSize = Number(params.pageSize);
  const pageSize = PAGE_SIZES.includes(requestedSize as (typeof PAGE_SIZES)[number]) ? requestedSize : 25;

  const where: Prisma.PaymentWhereInput = { waterPointId: { in: waterPointIds } };
  if (status) where.status = status;
  if (wp) where.waterPointId = wp;
  if (q) {
    where.OR = [
      { user: { fullName: { contains: q, mode: "insensitive" } } },
      { user: { phone: { contains: q } } },
      { externalReference: { contains: q, mode: "insensitive" } },
      { cashPointName: { contains: q, mode: "insensitive" } },
    ];
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const [total, pendingCount, confirmedToday] = await Promise.all([
    prisma.payment.count({ where }),
    prisma.payment.count({ where: { ...where, status: { in: REVIEW_STATUSES } } }),
    prisma.payment.aggregate({
      _sum: { amountAriary: true },
      where: { ...where, status: { in: ["SUCCESS", "CONFIRMED"] }, reviewedAt: { gte: todayStart } },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, Number(params.page || 1) || 1), totalPages);
  const pageRows = await prisma.payment.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (safePage - 1) * pageSize,
    take: pageSize,
    include: { user: true, plan: true, waterPoint: true },
  });
  const hasFilters = Boolean(q || status || wp || params.pageSize);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Fandoavana"
        description="Fandoavana mifandray amin’ireo toerana iandraiketanao ihany no hita eto. Tsy azo voamarina ny fandoavana amikoana ianao."
        actions={<Link href="/mpitantana" className={buttonStyles({ variant: "outline" })}>Miverina any Tontonana</Link>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Fandoavana hita" value={total} hint="Amin’ny toerana iandraiketanao" />
        <StatCard label="Miandry fanamarinana" value={pendingCount} hint="Mila fanamarinana" tone="warning" />
        <StatCard label="Vola voamarina androany" value={formatAriary(confirmedToday._sum?.amountAriary ?? 0)} hint="Voamarina androany" tone="success" />
      </div>

      <form method="get" className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input name="q" defaultValue={q} placeholder="Anarana, telefaona na laharana" className="pl-10" aria-label="Karohy fandoavana" />
        </div>
        <Select name="status" defaultValue={status} className="sm:w-52" aria-label="Sivano ny sata">
          <option value="">Sata rehetra</option>
          {ALL_STATUSES.map((item) => <option key={item} value={item}>{paymentStatusLabel(item)}</option>)}
        </Select>
        {managed.length > 1 ? (
          <Select name="wp" defaultValue={wp} className="sm:w-52" aria-label="Sivano ny toerana">
            <option value="">Toerana rehetra</option>
            {managed.map((link) => <option key={link.waterPointId} value={link.waterPointId}>{link.waterPoint.name}</option>)}
          </Select>
        ) : null}
        <Select name="pageSize" defaultValue={String(pageSize)} className="sm:w-36" aria-label="Isaky ny pejy">
          {PAGE_SIZES.map((size) => <option key={size} value={size}>{size} andalana</option>)}
        </Select>
        <div className="flex items-center gap-2">
          <button type="submit" className={buttonStyles()}>Hitady</button>
          {hasFilters ? <Link href={BASE_PATH} className={buttonStyles({ variant: "outline", size: "icon" })} aria-label="Averina ny sivana"><RotateCcw className="h-4 w-4" /></Link> : null}
        </div>
      </form>

      {pageRows.length === 0 ? (
        <EmptyState title="Tsy misy fandoavana mifanaraka" description="Ovay ny fikarohana na ny sivana sokajy." />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-[1040px] w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-alt text-[11px] font-bold uppercase tracking-[0.06em] text-muted">
                <tr>
                  <th className="px-4 py-3.5">Daty</th>
                  <th className="px-4 py-3.5">Mpampiasa</th>
                  <th className="px-4 py-3.5">Toerana</th>
                  <th className="px-4 py-3.5">Drafitra</th>
                  <th className="px-4 py-3.5">Fandoavana</th>
                  <th className="px-4 py-3.5">Sata</th>
                  <th className="px-4 py-3.5">Fanamarinana</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pageRows.map((payment) => (
                  <tr key={payment.id} className="align-top transition-colors hover:bg-primary-soft/30">
                    <td className="px-4 py-4 whitespace-nowrap text-xs text-muted">{formatDateTimeMG(payment.createdAt)}</td>
                    <td className="px-4 py-4">
                      <p className="font-semibold text-heading">{payment.user.fullName}</p>
                      <p className="mt-0.5 text-xs text-muted">{payment.user.phone}</p>
                    </td>
                    <td className="px-4 py-4 text-xs text-foreground">{payment.waterPoint?.name ?? "Tsy voasoratra"}</td>
                    <td className="px-4 py-4">
                      <p className="font-semibold text-heading">{payment.plan.nameMg}</p>
                      <p className="mt-0.5 text-xs font-medium text-primary-dark">{formatAriary(payment.amountAriary)}</p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-medium text-heading">{paymentMethodLabel(payment.method)}</p>
                      <p className="mt-0.5 text-xs text-muted">Laharana: {payment.externalReference || "-"}</p>
                      {payment.cashPointName ? <p className="text-xs text-muted">Mpandefa: {payment.cashPointName}</p> : null}
                      {payment.transferDate ? <p className="text-xs text-muted">Nalefa: {formatDateTimeMG(payment.transferDate)}</p> : null}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={payment.status} />
                      {payment.reviewNote ? <p className="mt-1.5 max-w-52 text-xs text-muted">{payment.reviewNote}</p> : null}
                    </td>
                    <td className="px-4 py-4">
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
            basePath={BASE_PATH}
            searchParams={{ q, status, wp, pageSize: String(pageSize) }}
          />
        </div>
      )}
    </div>
  );
}
