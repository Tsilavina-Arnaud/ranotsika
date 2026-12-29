export const instant = false;

import Link from "next/link";
import { Prisma } from "@prisma/client";
import { requireSuperAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { formatAriary } from "@/lib/format";

function dateInputValue(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
import { AnalyticsCharts } from "@/components/admin/analytics-charts";
import { PageHeader, StatCard } from "@/components/shared/page";
import { Alert } from "@/components/ui/feedback";
import { Input, Select } from "@/components/ui/input";
import { buttonStyles } from "@/components/ui/button";

const operators = [
  { code: "MVOLA", label: "MVola" },
  { code: "AIRTEL_MONEY", label: "Airtel Money" },
  { code: "ORANGE_MONEY", label: "Orange Money" },
] as const;

function parseDate(value: string | undefined, fallback: Date) {
  if (!value) return fallback;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

const DEFAULT_DAYS = 30;

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; waterPointId?: string }> }) {
  await requireSuperAdmin();
  const params = await searchParams;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const defaultFrom = new Date(today);
  defaultFrom.setDate(defaultFrom.getDate() - (DEFAULT_DAYS - 1));
  const defaultTo = today;
  const from = parseDate(params.from, defaultFrom);
  const to = parseDate(params.to, defaultTo);
  // Include the end date inclusive.
  const toExclusive = new Date(to.getTime() + 86_400_000);
  const waterPointId = params.waterPointId || "";

  const [waterPoints, totals, perDayRaw, perPointRaw, revenueRaw] = await Promise.all([
    prisma.waterPoint.findMany({ where: { deletedAt: null }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.$queryRaw<Array<{ total: number; pending: number; completed: number; cancelled: number; avgWaitMinutes: number | null; served: number }>>(Prisma.sql`
      SELECT
        COUNT(*)::int AS "total",
        COUNT(*) FILTER (WHERE e."status" IN ('WAITING','NOTIFIED','NOTIFYING','APPROACHING','PRESENT','SERVING'))::int AS "pending",
        COUNT(*) FILTER (WHERE e."status" IN ('COMPLETED','DONE'))::int AS "completed",
        COUNT(*) FILTER (WHERE e."status" IN ('CANCELLED','CANCELED','SKIPPED','ABSENT'))::int AS "cancelled",
        AVG(EXTRACT(EPOCH FROM (COALESCE(e."serviceStartedAt", e."completedAt") - e."createdAt")) / 60)::float8 AS "avgWaitMinutes",
        COUNT(*) FILTER (WHERE e."serviceStartedAt" IS NOT NULL)::int AS "served"
      FROM "QueueEntry" e
      JOIN "Queue" q ON q."id" = e."queueId"
      WHERE q."queueDate" >= ${from} AND q."queueDate" < ${toExclusive}
        AND (${waterPointId || null}::text IS NULL OR e."waterPointId" = ${waterPointId || null}::text)
    `),
    prisma.$queryRaw<Array<{ label: string; value: number }>>(Prisma.sql`
      SELECT to_char(q."queueDate" AT TIME ZONE 'UTC' + interval '3 hours', 'YYYY-MM-DD') AS label, COUNT(*)::int AS value
      FROM "QueueEntry" e JOIN "Queue" q ON q."id" = e."queueId"
      WHERE q."queueDate" >= ${from} AND q."queueDate" < ${toExclusive}
        AND (${waterPointId || null}::text IS NULL OR e."waterPointId" = ${waterPointId || null}::text)
      GROUP BY label ORDER BY label
    `),
    prisma.$queryRaw<Array<{ label: string; value: number }>>(Prisma.sql`
      SELECT wp."name" AS label, COUNT(e."id")::int AS value
      FROM "QueueEntry" e
      JOIN "WaterPoint" wp ON wp."id" = e."waterPointId"
      JOIN "Queue" q ON q."id" = e."queueId"
      WHERE q."queueDate" >= ${from} AND q."queueDate" < ${toExclusive}
        AND (${waterPointId || null}::text IS NULL OR e."waterPointId" = ${waterPointId || null}::text)
      GROUP BY wp."name" ORDER BY value DESC
    `),
    prisma.$queryRaw<Array<{ label: string; value: number }>>(Prisma.sql`
      SELECT p."method"::text AS label, COALESCE(SUM(p."amountAriary"), 0)::int AS value
      FROM "Payment" p
      WHERE p."status" IN ('SUCCESS','CONFIRMED') AND p."createdAt" >= ${from} AND p."createdAt" < ${toExclusive}
        AND (${waterPointId || null}::text IS NULL OR p."waterPointId" = ${waterPointId || null}::text)
      GROUP BY p."method" ORDER BY value DESC
    `),
  ]);

  const t = totals[0] ?? { total: 0, pending: 0, completed: 0, cancelled: 0, avgWaitMinutes: null, served: 0 };
  const cancellationRate = t.total ? Math.round((t.cancelled / t.total) * 100) : 0;
  const perDay = perDayRaw.length > 0 ? perDayRaw : [{ label: "Androany", value: 0 }];
  const perWaterPoint = waterPoints.map((point) => ({
    label: point.name,
    value: perPointRaw.find((row) => row.label === point.name)?.value ?? 0,
  }));
  const revenueByOperator = operators.map((operator) => ({
    label: operator.label,
    value: revenueRaw.find((row) => row.label === operator.code)?.value ?? 0,
  }));
  const totalRevenue = revenueByOperator.reduce((sum, row) => sum + row.value, 0);
  const hasData = t.total > 0 || totalRevenue > 0;
  const fromStr = dateInputValue(from);
  const toStr = dateInputValue(to);
  const presets = [7, 30, 90].map((days) => {
    const start = new Date(today);
    start.setDate(start.getDate() - (days - 1));
    const startStr = dateInputValue(start);
    const sp = new URLSearchParams({ from: startStr, to: toStr });
    if (waterPointId) sp.set("waterPointId", waterPointId);
    return {
      days,
      href: `/admin/analitika?${sp.toString()}`,
      active: fromStr === startStr && toStr === dateInputValue(today),
    };
  });

  return (
    <div className="space-y-8">
      <PageHeader title="Analitika" description="Statistika tena izy avy amin'ny angon-drakitra PostgreSQL." />

      <div className="card-surface space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-muted">Fe-potoana mijery haingana</span>
          <div className="flex flex-wrap gap-2">
            {presets.map((preset) => (
              <Link key={preset.days} href={preset.href} className={buttonStyles({ variant: preset.active ? "primary" : "outline", size: "sm" })}>
                {preset.days} andro
              </Link>
            ))}
          </div>
        </div>
        <form className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.2fr_auto] lg:items-end" method="get">
          <label className="space-y-1.5 text-xs font-semibold text-heading">Manomboka
            <Input type="date" name="from" defaultValue={fromStr} max={toStr} />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-heading">Hatramin’ny
            <Input type="date" name="to" defaultValue={toStr} min={fromStr} />
          </label>
          <label className="space-y-1.5 text-xs font-semibold text-heading">Toerana
            <Select name="waterPointId" defaultValue={waterPointId} className="sm:w-full">
              <option value="">Toerana rehetra</option>
              {waterPoints.map((point) => <option key={point.id} value={point.id}>{point.name}</option>)}
            </Select>
          </label>
          <button type="submit" className={buttonStyles()}>Haseho</button>
        </form>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Famandrihana" value={t.total} />
        <StatCard label="Miandry" value={t.pending} tone="warning" />
        <StatCard label="Vita" value={t.completed} tone="success" />
        <StatCard label="Nisy tonga" value={t.served} hint="Voakaray ny mpampiasa" />
        <StatCard label="Sal-an'ny fiandrasana" value={`${Math.round(t.avgWaitMinutes ?? 0)} min`} hint="Hatramin'ny efa ampiasaina ny atao" />
        <StatCard label="Taham-panafoanana" value={`${cancellationRate}%`} tone={cancellationRate > 10 ? "warning" : "success"} />
        <StatCard label="Vola voamarina" value={formatAriary(totalRevenue)} tone="success" />
        <StatCard label="Famatsiam-bola" value={revenueByOperator.filter((row) => row.value > 0).length} hint="Mpamatsy nandray fandoavana" />
      </div>

      {!hasData ? (
        <Alert variant="info">Tsy misy angona amin’ity fe-potoana na toerana ity. Hita foana ny axe sy ny mpamatsy tsirairay amin’ny tabilao.</Alert>
      ) : null}
      {waterPointId ? (
        <Alert variant="info">
          Angona aseho ho an’ny toerana tsirairay. Tsy mifandray amin’ny toerana hafa.
        </Alert>
      ) : null}
      <AnalyticsCharts perDay={perDay} perWaterPoint={perWaterPoint} revenueByOperator={revenueByOperator} />
    </div>
  );
}
