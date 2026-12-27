export const instant = false;

import { redirect } from "next/navigation";
import { ArrowRight, CheckCircle2, CircleSlash, Clock3, Play, UserPlus, Users } from "lucide-react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { displayTicketNumber, formatTimeMG } from "@/lib/format";
import { serviceDayStart, ACTIVE_ENTRY_STATUSES } from "@/lib/queue";
import { PageHeader, SectionHeading, StatCard } from "@/components/shared/page";
import { StatusBadge } from "@/components/shared/status";
import { Alert, EmptyState } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { parsePage } from "@/lib/admin-table";
import { callNextAction, toggleQueueOpenAction, updateQueueEntryStatusAction } from "../actions";
import { AddPhysicalForm } from "./add-physical-form";
import { QueueLive } from "@/components/queue/queue-live";

function ActionButton({ entryId, action, label, variant = "outline" }: { entryId: string; action: string; label: string; variant?: "outline" | "primary" | "danger" }) {
  return (
    <form action={updateQueueEntryStatusAction}>
      <input type="hidden" name="entryId" value={entryId} />
      <input type="hidden" name="action" value={action} />
      <Button type="submit" size="sm" variant={variant} className="px-2.5">
        {label}
      </Button>
    </form>
  );
}

const PER_PAGE = 20;

export default async function ManagerQueuePage({ searchParams }: { searchParams: Promise<{ wp?: string; page?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "MANAGER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/app");
  if (session.mustChangePassword) redirect("/ovaina-tenimiafina");

  const managed = await prisma.waterPointManager.findMany({
    where: { userId: session.id },
    include: { waterPoint: true },
    orderBy: { waterPoint: { name: "asc" } },
  });
  if (managed.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader title="Filaharana anio" description="Tsy mbola misy toerana voatendry amin’ity kaonty ity." />
        <EmptyState title="Tsy misy toerana voatendry" description="Mangataha amin’ny mpitantana ambony hampifandray ny kaontinao." />
      </div>
    );
  }

  const sp = await searchParams;
  const selectedId = sp.wp && managed.some((link) => link.waterPointId === sp.wp) ? sp.wp : managed[0].waterPointId;
  const point = managed.find((link) => link.waterPointId === selectedId)!.waterPoint;
  const queueDate = await serviceDayStart();
  const queue = await prisma.queue.findUnique({ where: { waterPointId_queueDate: { waterPointId: point.id, queueDate } } });
  const entries = queue
    ? await prisma.queueEntry.findMany({
        where: { queueId: queue.id },
        orderBy: { ticketNumber: "asc" },
        select: {
          id: true,
          source: true,
          ticketNumber: true,
          ticketCode: true,
          containersCount: true,
          status: true,
          createdAt: true,
          physicalName: true,
          user: { select: { fullName: true } },
        },
      })
    : [];

  const active = entries.filter((entry) => ACTIVE_ENTRY_STATUSES.includes(entry.status));
  const completed = entries.filter((entry) => ["COMPLETED", "DONE"].includes(entry.status));
  const skipped = entries.filter((entry) => ["SKIPPED", "ABSENT"].includes(entry.status));
  const next = active.find((entry) => ["WAITING", "APPROACHING"].includes(entry.status));
  const open = queue?.isOpen !== false;
  const currentPage = parsePage(sp.page);
  const totalPages = Math.max(1, Math.ceil(entries.length / PER_PAGE));
  const pageEntries = entries.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Filaharana anio"
        description={`${point.name} — ${point.fokontany}. Filaharana tokana ho an’ny famandrihana nomerika sy ny tonga mivantana.`}
        actions={
          <div className="flex items-center gap-3">
            <QueueLive waterPointId={point.id} />
            <form className="flex items-center gap-2">
            <Select name="wp" defaultValue={selectedId} className="h-10 w-56">
              {managed.map((link) => (
                <option key={link.waterPointId} value={link.waterPointId}>{link.waterPoint.name}</option>
              ))}
            </Select>
            <Button type="submit" size="md" variant="secondary">
                Asehoy <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Mavitrika" value={active.length} icon={<Users className="h-4 w-4" />} tone="accent" />
        <StatCard label="Vita" value={completed.length} icon={<CheckCircle2 className="h-4 w-4" />} tone="success" />
        <StatCard label="Tsy tonga" value={skipped.length} icon={<CircleSlash className="h-4 w-4" />} tone="warning" />
        <StatCard label="Manaraka" value={next ? displayTicketNumber(next.ticketNumber) : "—"} icon={<Clock3 className="h-4 w-4" />} />
        <StatCard label="Filaharana" value={open ? "Misokatra" : "Mikatona"} tone={open ? "success" : "danger"} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
        <div className="space-y-6">
          <section className="card-surface p-5">
            <SectionHeading title="Mpandray tonga mivantana" description="Ampidirina amin’ny filaharana tokana araka ny fotoana tongavana." />
            {open ? (
              <AddPhysicalForm waterPointId={point.id} max={point.maxContainersPerPerson} />
            ) : (
              <div className="mt-5"><Alert variant="warning">Mikatona ny filaharana. Sokafy aloha vao manampy mpandray.</Alert></div>
            )}
          </section>

          <section className="card-surface space-y-3 p-5">
            <h2 className="section-title">Hetsika haingana</h2>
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
            <p className="flex items-center gap-2 text-xs text-muted"><Play className="h-3.5 w-3.5" /> Ny fanovana sata rehetra dia voarakitra anaty firaketana hetsika.</p>
          </section>
        </div>

        <section className="card-surface overflow-hidden">
          <div className="border-b p-5">
            <h2 className="section-title">Lisitry ny filaharana</h2>
            <p className="mt-1 text-sm text-muted">{entries.length} laharana androany • Ora eo an-toerana.</p>
          </div>
          {entries.length === 0 ? (
            <div className="p-5"><EmptyState title="Tsy mbola misy filaharana" description="Manampia mpandray tonga mivantana na miandry famandrihana nomerika." /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b bg-background text-xs uppercase tracking-[0.06em] text-muted">
                  <tr>
                    <th className="px-4 py-3">Laharana</th>
                    <th className="px-4 py-3">Mpandray</th>
                    <th className="px-4 py-3">Loharano</th>
                    <th className="px-4 py-3">Siny</th>
                    <th className="px-4 py-3">Ora</th>
                    <th className="px-4 py-3">Sata</th>
                    <th className="px-4 py-3">Hetsika</th>
                  </tr>
                </thead>
                <tbody>
                  {pageEntries.map((entry) => (
                    <tr key={entry.id} className="border-b last:border-0 align-top">
                      <td className="px-4 py-3 font-extrabold text-primary-dark">{displayTicketNumber(entry.ticketNumber)}</td>
                      <td className="px-4 py-3 text-heading">{entry.user?.fullName ?? entry.physicalName ?? "—"}</td>
                      <td className="px-4 py-3 text-muted">{entry.source === "PHYSICAL" ? "Tonga mivantana" : "Nomerika"}</td>
                      <td className="px-4 py-3 text-muted">{entry.containersCount}</td>
                      <td className="px-4 py-3 text-muted">{formatTimeMG(entry.createdAt)}</td>
                      <td className="px-4 py-3"><StatusBadge status={entry.status} /></td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {["WAITING", "APPROACHING"].includes(entry.status) ? <ActionButton entryId={entry.id} action="APPROACH" label="Manatona" /> : null}
                          {["WAITING", "APPROACHING", "NOTIFIED", "NOTIFYING"].includes(entry.status) ? <ActionButton entryId={entry.id} action="CALL" label="Antsoy" /> : null}
                          {["WAITING", "APPROACHING", "NOTIFIED", "NOTIFYING"].includes(entry.status) ? <ActionButton entryId={entry.id} action="PRESENT" label="Tonga" variant="primary" /> : null}
                          {["PRESENT", "NOTIFIED", "NOTIFYING"].includes(entry.status) ? <ActionButton entryId={entry.id} action="SERVING" label="Karahina" /> : null}
                          {["SERVING", "PRESENT"].includes(entry.status) ? <ActionButton entryId={entry.id} action="DONE" label="Vita" /> : null}
                          {"WAITING APPROACHING NOTIFIED NOTIFYING PRESENT SERVING".split(" ").includes(entry.status) ? <ActionButton entryId={entry.id} action="ABSENT" label="Tsy tonga" /> : null}
                          {ACTIVE_ENTRY_STATUSES.includes(entry.status) ? <ActionButton entryId={entry.id} action="CANCEL" label="Foanana" variant="danger" /> : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination page={currentPage} totalPages={totalPages} total={entries.length} pageSize={PER_PAGE} basePath="/mpitantana/filaharana" searchParams={{ wp: selectedId }} />
        </section>
      </div>
    </div>
  );
}
