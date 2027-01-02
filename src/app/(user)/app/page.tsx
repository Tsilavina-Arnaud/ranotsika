export const instant = false;

import Link from "next/link";
import { redirect } from "next/navigation";
import { Bell, CalendarDays, Droplets, MapPin, Plus, TicketCheck } from "lucide-react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureActiveSubscription } from "@/lib/subscriptions";
import { displayTicketNumber, serviceDayStart } from "@/lib/format";
import { ACTIVE_ENTRY_STATUSES } from "@/lib/queue";
import { PageHeader, SectionHeading, StatCard } from "@/components/shared/page";
import { TicketCard } from "@/components/queue/ticket-card";
import { QueueLive } from "@/components/queue/queue-live";
import { EmptyState } from "@/components/ui/feedback";
import { buttonStyles } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default async function UserDashboardPage() {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "USER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/mpitantana");
  if (session.mustChangePassword) redirect("/ovaina-tenimiafina");

  const queueDate = await serviceDayStart();
  const subscription = await ensureActiveSubscription(session.id);
  const [activeEntry, waterPoints, unreadCount] = await Promise.all([
    prisma.queueEntry.findFirst({
      where: { userId: session.id, status: { in: ACTIVE_ENTRY_STATUSES } },
      include: { waterPoint: true, queue: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.waterPoint.findMany({
      where: {
        deletedAt: null,
        status: "ACTIVE",
        ...(session.fokontany ? { fokontany: session.fokontany } : {}),
      },
      orderBy: { name: "asc" },
      take: 6,
    }),
    prisma.notification.count({ where: { userId: session.id, isRead: false } }),
  ]);

  const entries = activeEntry
    ? await prisma.queueEntry.findMany({
        where: { queueId: activeEntry.queueId, status: { in: ACTIVE_ENTRY_STATUSES } },
        orderBy: { ticketNumber: "asc" },
        select: { id: true },
      })
    : [];
  const position = activeEntry ? entries.findIndex((entry) => entry.id === activeEntry.id) + 1 : 0;

  const queues = await prisma.queue.findMany({
    where: { waterPointId: { in: waterPoints.map((p) => p.id) }, queueDate },
    select: { id: true, waterPointId: true },
  });
  const grouped = queues.length
    ? await prisma.queueEntry.groupBy({
        by: ["queueId"],
        where: { queueId: { in: queues.map((q) => q.id) }, status: { in: ACTIVE_ENTRY_STATUSES } },
        _count: { _all: true },
      })
    : [];
  const countByQueueId = new Map(grouped.map((g) => [g.queueId, g._count._all]));
  const countByWaterPointId = new Map(queues.map((q) => [q.waterPointId, countByQueueId.get(q.id) ?? 0]));
  const queueCounts = waterPoints.map((point) => countByWaterPointId.get(point.id) ?? 0);

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Manao ahoana, ${session.fullName.split(" ")[0]} ?`}
        description="Araho ny laharanao, manaova famandrihana vaovao ary jereo ny toerana akaiky anao."
        actions={
          <Link href="/app/famandrihana-vaovao" className={buttonStyles()}>
            <Plus className="h-4 w-4" aria-hidden />
            Hamandrika vaovao
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Famandrihana"
          value={subscription?.plan.nameMg ?? "Famandrihana tsy voafetra"}
          hint={subscription ? (subscription.plan.monthlyQuota == null ? "Mandra-pahalany ny isa famandrihana" : `Sisa: ${subscription.remainingReservations ?? 0} / ${subscription.plan.monthlyQuota}`) : "Tsy misy famandrihana voafetra"}
          icon={<TicketCheck className="h-4 w-4" />}
        />
        <StatCard
          label="Laharana mavitrika"
          value={activeEntry ? displayTicketNumber(activeEntry.ticketNumber) : "—"}
          hint={activeEntry ? activeEntry.waterPoint.name : "Tsy misy laharana ankehitriny"}
          icon={<CalendarDays className="h-4 w-4" />}
        />
        <StatCard
          label="Toerana akaiky"
          value={waterPoints.length}
          hint={session.fokontany ? `Fokontany: ${session.fokontany}` : "Toerana misokatra rehetra"}
          icon={<MapPin className="h-4 w-4" />}
        />
        <StatCard
          label="Fampandrenesana vaovao"
          value={unreadCount}
          hint={unreadCount > 0 ? "Misy vaovao miandry anao" : "Tsy misy vaovao"}
          tone={unreadCount > 0 ? "accent" : "primary"}
          icon={<Bell className="h-4 w-4" />}
        />
      </div>

      {activeEntry ? (
        <section>
          <SectionHeading title="Ny laharanao anio" description="Asehoy ny kaody eto amin’ny toerana fakana rano." action={<QueueLive waterPointId={activeEntry.waterPointId} />} />
          <div className="mt-5">
            <TicketCard
              ticketCode={activeEntry.ticketCode}
              waterPoint={activeEntry.waterPoint.name}
              status={activeEntry.status}
              containersCount={activeEntry.containersCount}
              createdAt={activeEntry.createdAt}
              position={position}
              peopleAhead={Math.max(0, position - 1)}
              qrValue={activeEntry.ticketCode}
              href="/app/famandrihanako"
            />
          </div>
        </section>
      ) : null}

      <section>
        <SectionHeading
          title="Toerana fakana rano"
          description={session.fokontany ? `Toerana ao amin’ny fokontanin’ny ${session.fokontany}.` : "Toerana misokatra ho an’ny rehetra."}
          action={
            <Link href="/app/toerana-fakana-rano" className={buttonStyles({ variant: "secondary", size: "sm" })}>
              Jereo rehetra
            </Link>
          }
        />
        {waterPoints.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              title="Tsy mbola misy toerana akaiky"
              description="Jereo ny lisitry ny toerana fakana rano rehetra hisafidianana toerana hafa."
              action="Jereo ny toerana rehetra"
              href="/app/toerana-fakana-rano"
            />
          </div>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {waterPoints.map((point, index) => (
              <div key={point.id} className="card-surface p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-heading">{point.name}</h3>
                    <p className="mt-1 text-sm text-muted">{point.address}</p>
                  </div>
                  <Badge variant="success">Misokatra</Badge>
                </div>
                <div className="mt-4 flex items-center justify-between text-sm text-muted">
                  <span className="inline-flex items-center gap-1.5"><Droplets className="h-4 w-4 text-primary" aria-hidden /> Miandry: <strong className="text-heading">{queueCounts[index]}</strong></span>
                  <Link href={`/app/toerana-rano/${point.id}`} className="text-sm font-bold text-primary hover:underline">
                    Hijery
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
