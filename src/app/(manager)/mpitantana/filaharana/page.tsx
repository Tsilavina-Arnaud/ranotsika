export const instant = false;

import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, CircleSlash, Clock3, Play, RotateCcw, Search, UserPlus, Users } from "lucide-react";
import { Prisma, QueueEntrySource, QueueEntryStatus } from "@prisma/client";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { displayTicketNumber, formatTimeMG } from "@/lib/format";
import { serviceDayStart, ACTIVE_ENTRY_STATUSES } from "@/lib/queue";
import { buildAdminUrl, parsePage } from "@/lib/admin-table";
import { getManagedWaterPoints } from "@/lib/manager-scope";
import { PageHeader, StatCard } from "@/components/shared/page";
import { StatusBadge, STATUS_LABELS } from "@/components/shared/status";
import { Alert, EmptyState } from "@/components/ui/feedback";
import { Button, buttonStyles } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { callNextAction, toggleQueueOpenAction } from "../actions";
import { AddPhysicalForm } from "./add-physical-form";
import { QueueEntryActions, type QueueActionOption } from "./queue-entry-actions";
import { WaterPointSwitcher } from "./water-point-switcher";
import { QueueLive } from "@/components/queue/queue-live";

const BASE_PATH = "/mpitantana/filaharana";
const PAGE_SIZES = [10, 25, 50] as const;

const STATUS_GROUPS: { value: string; label: string; statuses: readonly QueueEntryStatus[] | null }[] = [
  { value: "", label: "Rehetra", statuses: null },
  { value: "WAITING", label: "Miandry", statuses: ["WAITING", "NOTIFYING", "APPROACHING"] },
  { value: "NOTIFIED", label: "Nampandrenesina", statuses: ["NOTIFIED"] },
  { value: "SERVING", label: "Eo am-panompoana", statuses: ["PRESENT", "SERVING"] },
  { value: "DONE", label: "Vita", statuses: ["COMPLETED", "DONE"] },
  { value: "ABSENT", label: "Tsy tonga / Nofoanana", statuses: ["SKIPPED", "ABSENT", "CANCELLED"] },
];

const TRANSITIONS: Record<string, Omit<QueueActionOption, "action"> & { from: readonly string[] }> = {
  APPROACH: { label: "Manatona", hint: "Akaiky ny anjara", variant: "outline", from: ["WAITING"] },
  CALL: { label: "Antsoy", hint: "Ampandrenesina", variant: "outline", from: ["WAITING", "APPROACHING"] },
  PRESENT: { label: "Tonga", hint: "Voamarina ny fahatongavana", variant: "primary", from: ["WAITING", "APPROACHING", "NOTIFIED", "NOTIFYING"] },
  SERVING: { label: "Karahina", hint: "Manomboka ny serivisy", variant: "primary", from: ["PRESENT"] },
  DONE: { label: "Vita", hint: "Vita ny fakana rano", variant: "primary", from: ["SERVING"] },
  ABSENT: { label: "Tsy tonga", hint: "Marihina tsy tonga", variant: "outline", from: ["WAITING", "APPROACHING", "NOTIFIED", "NOTIFYING", "PRESENT"] },
  CANCEL: { label: "Foanana", hint: "Averina ny laharana", variant: "danger", from: ACTIVE_ENTRY_STATUSES },
};

function actionsFor(entry: { status: string }) {
  const available = Object.entries(TRANSITIONS)
    .filter(([, option]) => option.from.includes(entry.status))
    .map(([action, option]) => ({ action, label: option.label, hint: option.hint, variant: option.variant }));
  const primaryKey = entry.status === "SERVING" ? "DONE" : entry.status === "PRESENT" ? "SERVING" : available.some((a) => a.action === "PRESENT") ? "PRESENT" : null;
  const primary = primaryKey ? available.find((option) => option.action === primaryKey) : undefined;
  return { primary, actions: available };
}

export default async function ManagerQueuePage({ searchParams }: { searchParams: Promise<{ wp?: string; q?: string; status?: string; source?: string; page?: string; pageSize?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "MANAGER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/app");
  if (session.mustChangePassword) redirect("/ovaina-tenimiafina");

  const managed = await getManagedWaterPoints(session.id);
  if (managed.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader title="Filaharana anio" description="Tsy mbola misy toerana voatendry amin’ity kaonty ity." />
        <EmptyState title="Tsy misy toerana voatendry" description="Mangataha amin’ny mpitantana ambony hampifandray ny kaontinao amin’ny toerana fakana rano." />
      </div>
    );
  }

  const sp = await searchParams;
  const selectedId = sp.wp && managed.some((link) => link.waterPointId === sp.wp) ? sp.wp : managed[0].waterPointId;
  const point = managed.find((link) => link.waterPointId === selectedId)!.waterPoint;
  const q = (sp.q || "").trim();
  const statusGroup = STATUS_GROUPS.find((group) => group.value === sp.status) ?? STATUS_GROUPS[0];
  const source = sp.source === "PHYSICAL" || sp.source === "DIGITAL" ? sp.source : "";
  const requestedSize = Number(sp.pageSize);
  const pageSize = PAGE_SIZES.includes(requestedSize as (typeof PAGE_SIZES)[number]) ? requestedSize : 25;

  const queueDate = await serviceDayStart();
  const queue = await prisma.queue.findUnique({ where: { waterPointId_queueDate: { waterPointId: point.id, queueDate } } });
  const allEntries = queue
    ? await prisma.queueEntry.findMany({
        where: { queueId: queue.id },
        select: {
          id: true,
          source: true,
          ticketNumber: true,
          ticketCode: true,
          containersCount: true,
          status: true,
          createdAt: true,
          physicalName: true,
          physicalPhone: true,
          user: { select: { fullName: true, phone: true } },
        },
        orderBy: { ticketNumber: "asc" },
      })
    : [];

  const active = allEntries.filter((entry) => ACTIVE_ENTRY_STATUSES.includes(entry.status));
  const completed = allEntries.filter((entry) => entry.status === "COMPLETED" || entry.status === "DONE");
  const skipped = allEntries.filter((entry) => entry.status === "SKIPPED" || entry.status === "ABSENT" || entry.status === "CANCELLED");
  const next = active.find((entry) => entry.status === "WAITING" || entry.status === "APPROACHING");
  const open = queue?.isOpen !== false;

  const where: Prisma.QueueEntryWhereInput = { queueId: queue?.id ?? "000000000000000000000000" };
  if (statusGroup.statuses) where.status = { in: [...statusGroup.statuses] };
  if (source) where.source = source as QueueEntrySource;
  if (q) {
    const digits = q.replace(/\D/g, "");
    const ticketNo = Number(digits);
    const or: Prisma.QueueEntryWhereInput[] = [
      { ticketCode: { contains: q, mode: "insensitive" } },
      { physicalName: { contains: q, mode: "insensitive" } },
      { physicalPhone: { contains: q } },
      { user: { fullName: { contains: q, mode: "insensitive" } } },
      { user: { phone: { contains: q } } },
    ];
    if (digits && Number.isInteger(ticketNo) && ticketNo > 0) or.push({ ticketNumber: ticketNo });
    where.OR = or;
  }

  const total = await prisma.queueEntry.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(parsePage(sp.page), totalPages);
  const filteredEntries = await prisma.queueEntry.findMany({
    where,
    orderBy: { ticketNumber: "asc" },
    skip: (currentPage - 1) * pageSize,
    take: pageSize,
    select: {
      id: true,
      source: true,
      ticketNumber: true,
      ticketCode: true,
      containersCount: true,
      status: true,
      createdAt: true,
      physicalName: true,
      physicalPhone: true,
      user: { select: { fullName: true, phone: true } },
    },
  });

  const hasFilters = Boolean(q || statusGroup.value || source || sp.pageSize);
  const tabQuery = { wp: selectedId, q, source, pageSize: String(pageSize) };
  const resetHref = `${BASE_PATH}?wp=${encodeURIComponent(selectedId)}`;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Filaharana anio"
        description={`${point.name} — ${point.fokontany}. Filaharana tokana ho an’ny famandrihana nomerika sy ny tonga mivantana.`}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <QueueLive waterPointId={point.id} />
            <WaterPointSwitcher waterPointId={selectedId} options={managed.map((link) => ({ id: link.waterPointId, name: link.waterPoint.name }))} />
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Mavitrika" value={active.length} hint="Ao anaty filaharana" icon={<Users className="h-4 w-4" />} tone="accent" />
        <StatCard label="Vita" value={completed.length} hint="Voaserivisy" icon={<CheckCircle2 className="h-4 w-4" />} tone="success" />
        <StatCard label="Tsy tonga" value={skipped.length} hint="Tsy tonga na nofoanana" icon={<CircleSlash className="h-4 w-4" />} tone="warning" />
        <StatCard label="Manaraka" value={next ? displayTicketNumber(next.ticketNumber) : "—"} hint={next?.user?.fullName ?? next?.physicalName ?? "Tsy misy laharana"} icon={<Clock3 className="h-4 w-4" />} />
        <StatCard label="Filaharana" value={open ? "Misokatra" : "Mikatona"} hint={open ? "Mandray laharana" : "Najanona vetivety"} tone={open ? "success" : "danger"} />
      </div>

      <div className="space-y-6">
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <section className="card-surface overflow-hidden">
            <div className="border-b border-border bg-primary-soft/50 px-5 py-4">
              <p className="text-xs font-bold uppercase tracking-[0.06em] text-primary-dark">Mpandray manaraka</p>
              <p className="mt-1 text-3xl font-extrabold tracking-[-0.03em] text-primary-dark">{next ? displayTicketNumber(next.ticketNumber) : "—"}</p>
              <p className="mt-1 text-xs text-muted">{next ? (next.user?.fullName ?? next.physicalName ?? "Mpanjifa tonga") : "Tsy misy laharana miandry"}</p>
            </div>
            <div className="space-y-2.5 p-5">
              <form action={callNextAction}>
                <input type="hidden" name="waterPointId" value={point.id} />
                <Button type="submit" disabled={!next || !open} className="w-full">
                  <UserPlus className="h-4 w-4" /> Antsoy ny manaraka
                </Button>
              </form>
              <form action={toggleQueueOpenAction}>
                <input type="hidden" name="waterPointId" value={point.id} />
                <input type="hidden" name="open" value={open ? "false" : "true"} />
                <Button type="submit" variant={open ? "danger" : "primary"} className="w-full">
                  {open ? "Ajanony vetivety" : "Sokafy ny filaharana"}
                </Button>
              </form>
              <p className="flex items-start gap-2 pt-1 text-xs text-muted"><Play className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Ny fanovana sata rehetra dia voarakitra anaty firaketana hetsika.</p>
            </div>
          </section>

          <section className="card-surface p-5">
            <div>
              <h2 className="text-base font-bold text-heading">Mpandray tonga mivantana</h2>
              <p className="mt-1 text-xs leading-5 text-muted">Ampidirina amin’ny filaharana tokana araka ny fotoana tongavana.</p>
            </div>
            <div className="mt-4">
              {open ? (
                <AddPhysicalForm waterPointId={point.id} max={point.maxContainersPerPerson} />
              ) : (
                <Alert variant="warning">Mikatona ny filaharana. Sokafy aloha vao manampy mpandray.</Alert>
              )}
            </div>
          </section>
        </div>

        <section className="card-surface overflow-hidden">
          <div className="border-b border-border px-5 py-4 sm:px-6">
            <div>
              <h2 className="text-base font-bold text-heading">Lisitry ny filaharana</h2>
              <p className="mt-1 text-xs text-muted">{allEntries.length} laharana androany • Ora eo an-toerana</p>
            </div>

            <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1" role="navigation" aria-label="Sivano ny sata">
              {STATUS_GROUPS.map((group) => {
                const count = group.statuses ? allEntries.filter((entry) => group.statuses?.includes(entry.status)).length : allEntries.length;
                const activeTab = group.value === statusGroup.value;
                return (
                  <Link
                    key={group.value || "all"}
                    href={buildAdminUrl(BASE_PATH, { ...tabQuery, status: group.value || undefined })}
                    aria-current={activeTab ? "page" : undefined}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${activeTab ? "bg-primary-solid text-on-primary" : "bg-surface-alt text-muted hover:text-primary-dark"}`}
                  >
                    {group.label}
                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${activeTab ? "bg-white/20" : "bg-surface text-heading"}`}>{count}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <form method="get" action={BASE_PATH} className="flex flex-col gap-3 border-b border-border bg-surface-alt/40 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
            <input type="hidden" name="wp" value={selectedId} />
            <input type="hidden" name="status" value={statusGroup.value} />
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
              <Input name="q" defaultValue={q} placeholder="Laharana, anarana na telefaona" className="pl-10" aria-label="Karohy ny filaharana" />
            </div>
            <Select name="source" defaultValue={source} className="sm:w-44" aria-label="Sivano ny loharano">
              <option value="">Loharano rehetra</option>
              <option value="DIGITAL">Nomerika</option>
              <option value="PHYSICAL">Tonga mivantana</option>
            </Select>
            <Select name="pageSize" defaultValue={String(pageSize)} className="sm:w-36" aria-label="Isaky ny pejy">
              {PAGE_SIZES.map((size) => <option key={size} value={size}>{size} andalana</option>)}
            </Select>
            <div className="flex items-center gap-2">
              <button type="submit" className={buttonStyles()}>Hitady</button>
              {hasFilters ? <Link href={resetHref} className={buttonStyles({ variant: "outline", size: "icon" })} aria-label="Averina ny sivana"><RotateCcw className="h-4 w-4" /></Link> : null}
            </div>
          </form>

          {filteredEntries.length === 0 ? (
            <div className="p-5 sm:p-6">
              <EmptyState
                title={hasFilters ? "Tsy misy laharana mifanaraka" : "Tsy mbola misy filaharana"}
                description={hasFilters ? "Ovay ny fikarohana na ny sivana." : "Manampia mpandray tonga mivantana na miandry famandrihana nomerika."}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-[820px] w-full text-left text-sm">
                <thead className="border-b border-border bg-surface-alt text-[11px] font-bold uppercase tracking-[0.06em] text-muted">
                  <tr>
                    <th className="px-4 py-3.5">Laharana</th>
                    <th className="px-4 py-3.5">Mpandray</th>
                    <th className="px-4 py-3.5">Loharano</th>
                    <th className="px-4 py-3.5 text-center">Siny</th>
                    <th className="px-4 py-3.5">Ora</th>
                    <th className="px-4 py-3.5">Sata</th>
                    <th className="px-4 py-3.5 text-right">Hetsika</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredEntries.map((entry) => {
                    const customerName = entry.user?.fullName ?? entry.physicalName ?? "Mpanjifa tonga";
                    const phone = entry.user?.phone ?? entry.physicalPhone;
                    const { primary, actions } = actionsFor(entry);
                    return (
                      <tr key={entry.id} className="transition-colors hover:bg-primary-soft/30">
                        <td className="px-4 py-3.5">
                          <span className="inline-flex min-w-12 justify-center rounded-lg bg-primary-soft px-2.5 py-1 font-extrabold tabular-nums text-primary-dark">
                            {displayTicketNumber(entry.ticketNumber)}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-heading">{customerName}</p>
                          {phone ? <p className="mt-0.5 text-xs text-muted">{phone}</p> : null}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${entry.source === "PHYSICAL" ? "bg-secondary-soft text-secondary-dark" : "bg-primary-soft text-primary-dark"}`}>
                            {entry.source === "PHYSICAL" ? "Tonga mivantana" : "Nomerika"}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-center font-semibold text-heading">{entry.containersCount}</td>
                        <td className="px-4 py-3.5 whitespace-nowrap text-xs text-muted">{formatTimeMG(entry.createdAt)}</td>
                        <td className="px-4 py-3.5 whitespace-nowrap"><StatusBadge status={entry.status} /></td>
                        <td className="px-4 py-3.5">
                          <QueueEntryActions
                            entryId={entry.id}
                            ticketCode={displayTicketNumber(entry.ticketNumber)}
                            customerName={customerName}
                            statusLabel={STATUS_LABELS[entry.status] ?? entry.status}
                            primary={primary}
                            actions={actions}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <Pagination
            page={currentPage}
            totalPages={totalPages}
            total={total}
            pageSize={pageSize}
            basePath={BASE_PATH}
            searchParams={{ wp: selectedId, q, status: statusGroup.value, source, pageSize: String(pageSize) }}
          />
        </section>
      </div>
    </div>
  );
}
