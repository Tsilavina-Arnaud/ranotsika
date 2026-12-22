export const instant = false;

import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock3, Droplets, Ticket, Users, Wallet } from "lucide-react";
import { requireSuperAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { formatAriary, formatDateTimeMG, serviceDayStart } from "@/lib/format";
import { ACTIVE_ENTRY_STATUSES } from "@/lib/queue";
import { getPlatformText } from "@/lib/config";
import { PageHeader, SectionHeading, StatCard } from "@/components/shared/page";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/feedback";
import { buttonStyles } from "@/components/ui/button";

export default async function AdminDashboardPage() {
  await requireSuperAdmin();

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const today = await serviceDayStart();

  const [userCount, managerCount, waterPointCount, activeSubs, pendingPayments, revenueMonth, todayEntries, completedToday, recentPayments, recentLogs, demoNotice] = await Promise.all([
    prisma.user.count({ where: { role: "USER" } }),
    prisma.user.count({ where: { role: "MANAGER" } }),
    prisma.waterPoint.count({ where: { status: "ACTIVE" } }),
    prisma.subscription.count({ where: { status: "ACTIVE" } }),
    prisma.payment.count({ where: { status: { in: ["PENDING", "VERIFYING"] } } }),
    prisma.payment.aggregate({ _sum: { amountAriary: true }, where: { status: "CONFIRMED", createdAt: { gte: monthStart } } }),
    prisma.queueEntry.count({ where: { queue: { queueDate: today }, status: { in: ACTIVE_ENTRY_STATUSES } } }),
    prisma.queueEntry.count({ where: { queue: { queueDate: today }, status: { in: ["COMPLETED", "DONE"] } } }),
    prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { user: true, plan: true },
    }),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 6, include: { actor: true } }),
    getPlatformText("demo_notice", ""),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Tontonana ankapobeny"
        description="Fanaraha-maso ny hetsika rehetra ao amin'ny RANOTSIKA: mpampiasa, filaharana, famandrihana ary fandoavana."
        actions={
          <Link href="/admin/toerana-rano" className={buttonStyles()}>
            Hitantana toerana rano <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Mpampiasa" value={userCount} hint="Kaonty karazana mpampiasa" icon={<Users className="h-4 w-4" />} />
        <StatCard label="Tompon'andraikitra" value={managerCount} hint="Kaonty mitantana toerana" icon={<Users className="h-4 w-4" />} />
        <StatCard label="Toerana miasa" value={waterPointCount} hint="Toerana fakana rano mavitrika" icon={<Droplets className="h-4 w-4" />} tone="accent" />
        <StatCard label="Famandrihana mavitrika" value={activeSubs} hint="Maimaim-poana, PLUS, UNLIMITED" icon={<Ticket className="h-4 w-4" />} tone="success" />
        <StatCard label="Fandoavana miandry" value={pendingPayments} hint="Milaza fanamarinan'ny mpitantana ambony" icon={<Wallet className="h-4 w-4" />} tone="warning" />
        <StatCard label="Vola voamarina" value={formatAriary(revenueMonth._sum.amountAriary ?? 0)} hint="Volana ankehitriny" icon={<Wallet className="h-4 w-4" />} tone="success" />
        <StatCard label="Filaharana anio" value={todayEntries} hint="Mpandray mavitrika" icon={<Clock3 className="h-4 w-4" />} tone="accent" />
        <StatCard label="Vita anio" value={completedToday} hint="Rano azo" icon={<CheckCircle2 className="h-4 w-4" />} tone="success" />
      </div>

      {demoNotice ? (
        <div className="rounded-xl border border-[#f0d6a8] bg-warning-soft px-4 py-3 text-sm leading-6 text-warning">
          {demoNotice}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <SectionHeading title="Fandoavana farany" description="Hamarino haingana ny fandoavana miandry." />
          <div className="card-surface mt-5 divide-y divide-border overflow-hidden">
            {recentPayments.length === 0 ? (
              <EmptyState title="Tsy mbola misy fandoavana" description="Hisy fandoavana hiseho ety rehefa misy mpampiasa mividy famandrihana." />
            ) : (
              recentPayments.map((payment) => (
                <div key={payment.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div>
                    <p className="text-sm font-semibold text-heading">{payment.user.fullName}</p>
                    <p className="text-xs text-muted">{payment.plan.nameMg} • {formatDateTimeMG(payment.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-heading">{formatAriary(payment.amountAriary)}</span>
                    <StatusBadge status={payment.status} />
                  </div>
                </div>
              ))
            )}
          </div>
          <Link href="/admin/fandoavana" className={buttonStyles({ variant: "secondary", size: "sm" })}>
            Jereo ny fandoavana rehetra
          </Link>
        </section>

        <section>
          <SectionHeading title="Hetsika farany" description="Hetsika voarakitra ao amin'ny firaketana hetsika." />
          <div className="card-surface mt-5 divide-y divide-border overflow-hidden">
            {recentLogs.length === 0 ? (
              <EmptyState title="Tsy mbola misy hetsika" description="Hetsikan'ny mpitantana ambony, ny tompon'andraikitra ary ny rafitra no voarakitra ety." />
            ) : (
              recentLogs.map((log) => (
                <div key={log.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div>
                    <p className="text-sm font-semibold text-heading">{log.action}</p>
                    <p className="text-xs text-muted">{log.actor?.fullName ?? "Rafitra"} • {formatDateTimeMG(log.createdAt)}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{log.entityType}</span>
                </div>
              ))
            )}
          </div>
          <Link href="/admin/journal" className={buttonStyles({ variant: "secondary", size: "sm" })}>
            Sokafy ny firaketana hetsika
          </Link>
        </section>
      </div>
    </div>
  );
}
