export const instant = false;

import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CheckCircle2, Clock3, Droplets, RotateCcw, Search, ShieldCheck, UserX } from "lucide-react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { displayTicketNumber, serviceDayStart } from "@/lib/format";
import { ACTIVE_ENTRY_STATUSES } from "@/lib/queue";
import { parsePage } from "@/lib/admin-table";
import { getManagedWaterPoints } from "@/lib/manager-scope";
import { PageHeader, SectionHeading, StatCard } from "@/components/shared/page";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/feedback";
import { buttonStyles } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";

const PER_PAGE = 10;
const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Mavitrika" },
  { value: "TEMP_CLOSED", label: "Mikatona vetivety" },
  { value: "SUSPENDED", label: "Natsahatra" },
] as const;

const isDone = (status: string) => status === "COMPLETED" || status === "DONE";
const isSkipped = (status: string) => status === "SKIPPED" || status === "ABSENT";

export default async function ManagerDashboardPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "MANAGER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/app");
  if (session.mustChangePassword) redirect("/ovaina-tenimiafina");

  const managed = await getManagedWaterPoints(session.id);
  const ids = managed.map((link) => link.waterPointId);
  const queueDate = await serviceDayStart();

  const [entries, queues] = ids.length
    ? await Promise.all([
        prisma.queueEntry.findMany({
          where: { waterPointId: { in: ids }, queue: { queueDate } },
          select: { waterPointId: true, status: true },
        }),
        prisma.queue.findMany({
          where: { waterPointId: { in: ids }, queueDate },
          select: { waterPointId: true, isOpen: true, nextTicketNo: true },
        }),
      ])
    : [[], []];

  const queueMap = new Map(queues.map((queue) => [queue.waterPointId, queue]));
  const statsByPoint = new Map<string, { active: number; done: number; skipped: number }>();
  for (const id of ids) statsByPoint.set(id, { active: 0, done: 0, skipped: 0 });
  for (const entry of entries) {
    const stat = statsByPoint.get(entry.waterPointId);
    if (!stat) continue;
    if (ACTIVE_ENTRY_STATUSES.includes(entry.status)) stat.active += 1;
    else if (isDone(entry.status)) stat.done += 1;
    else if (isSkipped(entry.status)) stat.skipped += 1;
  }

  const totals = [...statsByPoint.values()].reduce(
    (acc, stat) => ({ active: acc.active + stat.active, done: acc.done + stat.done, skipped: acc.skipped + stat.skipped }),
    { active: 0, done: 0, skipped: 0 },
  );

  const params = await searchParams;
  const q = (params.q || "").trim();
  const needle = q.toLowerCase();
  const status = STATUS_OPTIONS.some((option) => option.value === params.status) ? params.status : "";
  const filtered = managed.filter(({ waterPoint }) => {
    if (status && waterPoint.status !== status) return false;
    if (!needle) return true;
    return [waterPoint.name, waterPoint.address, waterPoint.fokontany, waterPoint.neighborhood, waterPoint.commune, waterPoint.district]
      .some((value) => value.toLowerCase().includes(needle));
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const currentPage = Math.min(parsePage(params.page), totalPages);
  const pageLinks = filtered.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Tontonana fanaraha-maso"
        description="Fitantanana ny filaharana amin’ny toerana fakana rano iandraiketanao ihany."
        actions={
          <>
            <Link href="/mpitantana/filaharana" className={buttonStyles()}>
              Sokafy ny filaharana <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/mpitantana/kaonty/fandoavana" className={buttonStyles({ variant: "outline" })}>
              Fandoavana
            </Link>
          </>
        }
      />

      <div className="card-surface flex items-start gap-3 border-primary/20 bg-primary-soft/60 px-4 py-3.5 sm:px-5">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
        <div className="text-sm leading-6 text-primary-dark">
          <p className="font-bold">Fidirana voafetra amin’ny toeranao</p>
          <p className="text-xs opacity-90">Ny filaharana sy ny fandoavana ao amin’ny toerana voatendry aminao ihany no hita eto. Ny mpitantana ambony no mamaritra ireo toerana ireo.</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Toerana iandraiketana" value={managed.length} hint="Voatendry amin’ity kaonty ity" icon={<Droplets className="h-4 w-4" />} />
        <StatCard label="Mavitrika anio" value={totals.active} hint="Miandry na eo am-panompoana" icon={<Clock3 className="h-4 w-4" />} tone="accent" />
        <StatCard label="Vita anio" value={totals.done} hint="Laharana voaserivisy" icon={<CheckCircle2 className="h-4 w-4" />} tone="success" />
        <StatCard label="Tsy tonga" value={totals.skipped} hint="Tsy tonga na nofoanana" icon={<UserX className="h-4 w-4" />} tone="warning" />
      </div>

      <section className="space-y-5">
        <SectionHeading title="Toerana fakana rano" description="Safidio toerana hitantana ny filaharana androany." />

        {managed.length > 0 ? (
          <form method="get" className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
              <Input name="q" defaultValue={q} placeholder="Karohy anarana, adiresy na fokontany" className="pl-10" aria-label="Karohy toerana" />
            </div>
            <Select name="status" defaultValue={status} className="sm:w-52" aria-label="Sivano ny sata">
              <option value="">Sata rehetra</option>
              {STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </Select>
            <div className="flex items-center gap-2">
              <button type="submit" className={buttonStyles()}>Hitady</button>
              {(q || status) ? <Link href="/mpitantana" className={buttonStyles({ variant: "outline", size: "icon" })} aria-label="Averina ny sivana"><RotateCcw className="h-4 w-4" /></Link> : null}
            </div>
          </form>
        ) : null}

        {filtered.length === 0 ? (
          <EmptyState
            title={managed.length === 0 ? "Tsy mbola misy toerana voatendry" : "Tsy misy toerana mifanaraka"}
            description={managed.length === 0 ? "Mangataha amin’ny mpitantana ambony hampifandray ny kaontinao amin’ny toerana fakana rano." : "Ovay ny fikarohana na ny sivana sata."}
          />
        ) : (
          <div className="card-surface overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-[860px] w-full text-left text-sm">
                <thead className="border-b bg-surface-alt text-[11px] font-bold uppercase tracking-[0.06em] text-muted">
                  <tr>
                    <th className="px-5 py-3.5">Toerana</th>
                    <th className="px-5 py-3.5">Fokontany & faritra</th>
                    <th className="px-5 py-3.5">Filaharana anio</th>
                    <th className="px-5 py-3.5">Sata</th>
                    <th className="px-5 py-3.5 text-right">Hetsika</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pageLinks.map(({ waterPoint }) => {
                    const queue = queueMap.get(waterPoint.id);
                    const stat = statsByPoint.get(waterPoint.id) ?? { active: 0, done: 0, skipped: 0 };
                    const open = queue?.isOpen !== false;
                    return (
                      <tr key={waterPoint.id} className="transition-colors hover:bg-primary-soft/30">
                        <td className="px-5 py-4">
                          <p className="font-bold text-heading">{waterPoint.name}</p>
                          <p className="mt-0.5 text-xs text-muted">{waterPoint.address}</p>
                          <p className="mt-1 text-[11px] text-muted">Fetra: {waterPoint.maxContainersPerPerson} siny</p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-xs font-medium text-foreground">{waterPoint.fokontany} • {waterPoint.neighborhood}</p>
                          <p className="mt-0.5 text-xs text-muted">{waterPoint.commune} • {waterPoint.district}</p>
                        </td>
                        <td className="px-5 py-4">
                          <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold ${open ? "bg-success-soft text-success" : "bg-danger-soft text-danger"}`}>
                            {open ? "Misokatra" : "Mikatona"}
                          </span>
                          <p className="mt-1.5 text-xs text-muted">
                            Mavitrika: <strong className="text-heading">{stat.active}</strong> • Vita: <strong className="text-heading">{stat.done}</strong> • Manaraka: <strong className="text-primary-dark">{displayTicketNumber(queue?.nextTicketNo ?? 1)}</strong>
                          </p>
                        </td>
                        <td className="px-5 py-4"><StatusBadge status={waterPoint.status} /></td>
                        <td className="px-5 py-4 text-right">
                          <Link href={`/mpitantana/filaharana?wp=${waterPoint.id}`} className={buttonStyles({ variant: "secondary", size: "sm" })}>
                            Hitantana <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={currentPage} totalPages={totalPages} total={filtered.length} pageSize={PER_PAGE} basePath="/mpitantana" searchParams={{ q, status }} />
          </div>
        )}
      </section>
    </div>
  );
}
