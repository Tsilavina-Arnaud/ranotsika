export const instant = false;

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Droplets, MapPin } from "lucide-react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureActiveSubscription } from "@/lib/subscriptions";
import { displayTicketNumber } from "@/lib/format";
import { ACTIVE_ENTRY_STATUSES } from "@/lib/queue";
import { getBookingDay } from "@/lib/booking-day";
import { PageHeader, StatCard } from "@/components/shared/page";
import { StatusBadge } from "@/components/shared/status";
import { TicketCard } from "@/components/queue/ticket-card";
import { Alert, EmptyState } from "@/components/ui/feedback";
import { buttonStyles } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/ui/pagination";
import { parsePage } from "@/lib/admin-table";
import { cancelMyTicketAction } from "../../actions";
import { ReserveForm } from "./reserve-form";

const PER_PAGE = 15;

export default async function UserWaterPointPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const sp = await searchParams;
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "USER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/mpitantana");
  if (session.mustChangePassword) redirect("/ovaina-tenimiafina");

  const { id } = await params;
  const point = await prisma.waterPoint.findUnique({ where: { id } });
  if (!point || point.deletedAt) notFound();

  const bookingDay = await getBookingDay();
  const subscription = await ensureActiveSubscription(session.id);
  const [queue, myEntry] = await Promise.all([
    prisma.queue.findUnique({ where: { waterPointId_queueDate: { waterPointId: id, queueDate: bookingDay.queueDate } } }),
    prisma.queueEntry.findFirst({
      where: { userId: session.id, waterPointId: id, status: { in: ACTIVE_ENTRY_STATUSES } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        queueId: true,
        userId: true,
        source: true,
        ticketNumber: true,
        ticketCode: true,
        containersCount: true,
        status: true,
        createdAt: true,
      },
    }),
  ]);

  const entries = queue
    ? await prisma.queueEntry.findMany({
        where: { queueId: queue.id },
        orderBy: { ticketNumber: "asc" },
        select: {
          id: true,
          userId: true,
          source: true,
          ticketNumber: true,
          ticketCode: true,
          containersCount: true,
          status: true,
          createdAt: true,
        },
      })
    : [];

  const active = entries.filter((entry) => ACTIVE_ENTRY_STATUSES.includes(entry.status));
  const position = myEntry
    ? (await prisma.queueEntry.count({
        where: { queueId: myEntry.queueId, status: { in: ACTIVE_ENTRY_STATUSES }, ticketNumber: { lt: myEntry.ticketNumber } },
      })) + 1
    : 0;
  const peopleAhead = position > 0 ? position - 1 : 0;
  const myEntryTomorrow = Boolean(myEntry && bookingDay.isTomorrow && myEntry.ticketCode.startsWith(bookingDay.dateKey.replace(/-/g, "")));
  const currentPage = parsePage(sp.page);
  const totalPages = Math.max(1, Math.ceil(entries.length / PER_PAGE));
  const pageEntries = entries.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);

  return (
    <div className="space-y-7">
      <Link href="/app" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Hiverina
      </Link>

      <PageHeader
        title={point.name}
        description={`${point.address} • ${point.fokontany}, ${point.commune}, ${point.district}, ${point.region}`}
        actions={<Badge variant={point.status === "ACTIVE" ? "success" : "warning"}>{point.status === "ACTIVE" ? "Misokatra" : "Mikatona"}</Badge>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Olona miandry" value={active.length} icon={<Droplets className="h-4 w-4" />} />
        <StatCard label="Laharanao" value={myEntry ? displayTicketNumber(myEntry.ticketNumber) : "—"} tone="accent" />
        <StatCard label="Eo alohanao" value={myEntry ? peopleAhead : "—"} hint={myEntry ? `Toerana faha-${position}` : undefined} />
      </div>

      {myEntry ? (
        <section>
          <p className="mb-4 text-sm font-semibold text-heading">{myEntryTomorrow ? "Ny laharanao rahampitso" : "Ny laharanao anio"}</p>
          <TicketCard
            ticketCode={myEntry.ticketCode}
            waterPoint={point.name}
            status={myEntry.status}
            containersCount={myEntry.containersCount}
            createdAt={myEntry.createdAt}
            position={position}
            peopleAhead={peopleAhead}
            qrValue={myEntry.ticketCode}
            cancelAction={
              <form action={cancelMyTicketAction}>
                <input type="hidden" name="entryId" value={myEntry.id} />
                <button type="submit" className={buttonStyles({ variant: "danger", size: "sm" })}>
                  Hanafoana ny laharako
                </button>
              </form>
            }
          />
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <section className="card-surface p-5">
          <h2 className="section-title">Hamandrika toerana</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Ny laharanao dia ampidirina amin’ny filaharana tokana. Tsy misy laharana manokana ho an’ny mpampiasa famandrihana.
          </p>
          {bookingDay.isTomorrow ? (
            <div className="mt-4">
              <Alert variant="info">Aorian’ny {String(bookingDay.cutoffHour).padStart(2, "0")}:00 dia ho an’ny filaharana rahampitso ny famandrihana vaovao.</Alert>
            </div>
          ) : null}
          <div className="mt-4 rounded-xl border border-border bg-background p-3 text-xs text-muted">
            <p><strong className="text-heading">Famandrihana:</strong> {subscription?.plan.nameMg ?? "MAIMAIM-POANA"}</p>
            <p className="mt-1">
              <strong className="text-heading">Sisa:</strong>{" "}
              {subscription ? (subscription.remainingReservations == null ? "Tsy voafetra" : subscription.remainingReservations) : "—"}
            </p>
          </div>
          {myEntry ? (
            <div className="mt-5">
              <Alert variant="info">Efa manana laharana mavitrika ianao. Hano foana io alohan’ny hamandrihana hafa.</Alert>
            </div>
          ) : point.status === "ACTIVE" && queue?.isOpen !== false ? (
            <ReserveForm waterPointId={point.id} max={point.maxContainersPerPerson} tomorrow={bookingDay.isTomorrow} />
          ) : (
            <div className="mt-5"><Alert variant="warning">Mikatona ity toerana ity amin’izao fotoana izao.</Alert></div>
          )}
          <div className="mt-5 flex items-start gap-2 text-xs text-muted">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
            <span>Ora: {point.openingHours || "Tsy voafaritra"} • Andro: {point.openingDays || "Tsy voafaritra"}</span>
          </div>
        </section>

        <section className="card-surface overflow-hidden">
          <div className="border-b p-5">
            <h2 className="section-title">{bookingDay.isTomorrow ? "Filaharana rahampitso" : "Filaharana anio"}</h2>
            <p className="mt-1 text-sm text-muted">Laharana sy sata ihany no aseho; tsy aseho ny mombamomba manokana.</p>
          </div>
          {entries.length === 0 ? (
            <div className="p-5"><EmptyState title="Tsy mbola misy filaharana" description={bookingDay.isTomorrow ? "Ianao no afaka mamandrika voalohany rahampitso." : "Ianao no afaka mamandrika voalohany androany."} /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b bg-background text-xs uppercase tracking-[0.06em] text-muted">
                  <tr>
                    <th className="px-5 py-3">Laharana</th>
                    <th className="px-5 py-3">Loharano</th>
                    <th className="px-5 py-3">Siny</th>
                    <th className="px-5 py-3">Sata</th>
                  </tr>
                </thead>
                <tbody>
                  {pageEntries.map((entry) => (
                    <tr key={entry.id} className={`border-b last:border-0 ${entry.userId === session.id ? "bg-primary-soft/60" : ""}`}>
                      <td className="px-5 py-3 font-bold text-heading">
                        {displayTicketNumber(entry.ticketNumber)}
                        {entry.userId === session.id ? <span className="ml-2 text-xs font-semibold text-primary">(Anao)</span> : null}
                      </td>
                      <td className="px-5 py-3 text-muted">{entry.source === "PHYSICAL" ? "Tonga mivantana" : "Famandrihana nomerika"}</td>
                      <td className="px-5 py-3 text-muted">{entry.containersCount}</td>
                      <td className="px-5 py-3"><StatusBadge status={entry.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination page={currentPage} totalPages={totalPages} total={entries.length} pageSize={PER_PAGE} basePath={`/app/toerana-rano/${id}`} />
        </section>
      </div>
    </div>
  );
}
