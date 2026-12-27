export const instant = false;

import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { displayTicketNumber, formatDateTimeMG } from "@/lib/format";
import { ACTIVE_ENTRY_STATUSES } from "@/lib/queue";
import { PageHeader, SectionHeading } from "@/components/shared/page";
import { StatusBadge } from "@/components/shared/status";
import { TicketCard } from "@/components/queue/ticket-card";
import { EmptyState } from "@/components/ui/feedback";
import { buttonStyles } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { parsePage } from "@/lib/admin-table";
import { cancelMyTicketAction } from "../actions";

const PER_PAGE = 10;

export default async function MyTicketsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "USER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/mpitantana");
  if (session.mustChangePassword) redirect("/ovaina-tenimiafina");

  const sp = await searchParams;
  const currentPage = parsePage(sp.page);
  const [activeEntries, entries, total] = await Promise.all([
    prisma.queueEntry.findMany({
      where: { userId: session.id, status: { in: ACTIVE_ENTRY_STATUSES } },
      include: { waterPoint: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.queueEntry.findMany({
      where: { userId: session.id },
      include: { waterPoint: true },
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * PER_PAGE,
      take: PER_PAGE,
    }),
    prisma.queueEntry.count({ where: { userId: session.id } }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));

  const ranks = await Promise.all(
    activeEntries.map(async (entry) => {
      const queueEntries = await prisma.queueEntry.findMany({
        where: { queueId: entry.queueId, status: { in: ACTIVE_ENTRY_STATUSES } },
        orderBy: { ticketNumber: "asc" },
        select: { id: true },
      });
      const position = queueEntries.findIndex((item) => item.id === entry.id) + 1;
      return { id: entry.id, position };
    }),
  );
  const rankMap = new Map(ranks.map((rank) => [rank.id, rank.position]));

  return (
    <div className="space-y-8">
      <PageHeader
        title="Laharako"
        description="Ny famandrihanao anio sy ny tantaran’ny laharanao rehetra."
        actions={
          <Link href="/app/famandrihana-vaovao" className={buttonStyles()}>
            <Plus className="h-4 w-4" aria-hidden />
            Hamandrika vaovao
          </Link>
        }
      />

      <section>
        <SectionHeading title="Laharana mavitrika" description="Asehoy ny kaody eo amin’ny toerana fakana rano." />
        {activeEntries.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              title="Tsy misy laharana mavitrika"
              description="Manomboka famandrihana vaovao hahazoana laharana androany."
              action="Hamandrika laharana"
              href="/app/famandrihana-vaovao"
            />
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {activeEntries.map((entry) => {
              const position = rankMap.get(entry.id) ?? 0;
              return (
                <TicketCard
                  key={entry.id}
                  ticketCode={entry.ticketCode}
                  waterPoint={entry.waterPoint.name}
                  status={entry.status}
                  containersCount={entry.containersCount}
                  createdAt={entry.createdAt}
                  position={position}
                  peopleAhead={Math.max(0, position - 1)}
                  qrValue={entry.ticketCode}
                  href={`/app/toerana-rano/${entry.waterPointId}`}
                  cancelAction={
                    <form action={cancelMyTicketAction}>
                      <input type="hidden" name="entryId" value={entry.id} />
                      <button type="submit" className={buttonStyles({ variant: "danger", size: "sm" })}>
                        Hanafoana
                      </button>
                    </form>
                  }
                />
              );
            })}
          </div>
        )}
      </section>

      <section className="card-surface overflow-hidden">
        <div className="border-b p-5">
          <h2 className="section-title">Tantaran’ny laharana</h2>
        </div>
        {entries.length === 0 ? (
          <div className="p-5"><EmptyState title="Tsy mbola nisy laharana" description="Ny famandrihanao rehetra dia hiseho eto." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b bg-background text-xs uppercase tracking-[0.06em] text-muted">
                <tr>
                  <th className="px-5 py-3">Laharana</th>
                  <th className="px-5 py-3">Toerana</th>
                  <th className="px-5 py-3">Daty</th>
                  <th className="px-5 py-3">Siny</th>
                  <th className="px-5 py-3">Sata</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id} className="border-b last:border-0">
                    <td className="px-5 py-3 font-bold text-heading">{displayTicketNumber(entry.ticketNumber)}</td>
                    <td className="px-5 py-3 text-muted">{entry.waterPoint.name}</td>
                    <td className="px-5 py-3 text-muted">{formatDateTimeMG(entry.createdAt)}</td>
                    <td className="px-5 py-3 text-muted">{entry.containersCount}</td>
                    <td className="px-5 py-3"><StatusBadge status={entry.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={currentPage} totalPages={totalPages} total={total} pageSize={PER_PAGE} basePath="/app/famandrihanako" />
      </section>
    </div>
  );
}
