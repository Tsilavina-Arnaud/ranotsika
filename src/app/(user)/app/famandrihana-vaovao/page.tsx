export const instant = false;

import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Droplets, MapPin } from "lucide-react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { activeSubscriptionWhere } from "@/lib/subscriptions";
import { ACTIVE_ENTRY_STATUSES } from "@/lib/queue";
import { getPublicWaterPoints } from "@/features/water-points/queries";
import { PageHeader, SectionHeading } from "@/components/shared/page";
import { TicketCard } from "@/components/queue/ticket-card";
import { Alert, EmptyState } from "@/components/ui/feedback";
import { buttonStyles } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ReserveForm } from "../toerana-rano/[id]/reserve-form";

export default async function NewReservationPage() {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "USER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/mpitantana");
  if (session.mustChangePassword) redirect("/ovaina-tenimiafina");

  const [subscription, activeEntry, points] = await Promise.all([
    prisma.subscription.findFirst({
      where: activeSubscriptionWhere(session.id),
      include: { plan: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.queueEntry.findFirst({
      where: { userId: session.id, status: { in: ACTIVE_ENTRY_STATUSES } },
      include: { waterPoint: true },
      orderBy: { createdAt: "desc" },
    }),
    getPublicWaterPoints(),
  ]);

  const active = await (async () => {
    if (!activeEntry) return [];
    return prisma.queueEntry.findMany({
      where: { waterPointId: activeEntry.waterPointId, status: { in: ACTIVE_ENTRY_STATUSES } },
      orderBy: { ticketNumber: "asc" },
      select: { id: true },
    });
  })();
  const position = activeEntry ? active.findIndex((entry) => entry.id === activeEntry.id) + 1 : 0;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Hamandrika laharana vaovao"
        description="Safidio ny toerana fakana rano, dia ampidiro amin’ny filaharana tokana ny laharanao."
        actions={<Badge variant={subscription ? "success" : "warning"}>{subscription?.plan.nameMg ?? "MAIMAIM-POANA"}</Badge>}
      />

      {activeEntry ? (
        <section>
          <SectionHeading title="Misy laharana mavitrika" description="Hano foana ny laharanao ankehitriny vao afaka mamandrika hafa." />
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

      {subscription?.plan.monthlyQuota != null && (subscription.remainingReservations ?? 0) <= 0 ? (
        <Alert variant="warning" title="Lany ny famandrihanao">
          Havaozy ny famandrihanao ao amin’ny <Link href="/app/kaontiko" className="font-bold underline">kaontiko</Link> vao afaka mamandrika indray.
        </Alert>
      ) : null}

      <section>
        <SectionHeading title="Toerana misokatra" description={`${points.length} toerana hita.`} />
        {points.length === 0 ? (
          <div className="mt-5">
            <EmptyState title="Tsy misy toerana misokatra" description="Miverina indray rehefa misy toerana vaovao voasoratra." />
          </div>
        ) : (
          <div className="mt-5 grid gap-5 xl:grid-cols-2">
            {points.map((point) => (
              <div key={point.id} className="card-surface p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-heading">{point.name}</h3>
                    <p className="mt-1 flex items-start gap-2 text-sm text-muted">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                      {point.address}, {point.fokontany}
                    </p>
                  </div>
                  <Badge variant={point.queueOpen ? "success" : "warning"}>{point.queueOpen ? "Misokatra" : "Mikatona"}</Badge>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5"><Droplets className="h-3.5 w-3.5 text-primary" aria-hidden /> Miandry: <strong className="text-heading">{point.waiting}</strong></span>
                  <span>Siny: <strong className="text-heading">{point.maxContainersPerPerson}</strong></span>
                  <span>{point.region}</span>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Link href={`/app/toerana-rano/${point.id}`} className={buttonStyles({ variant: "outline", size: "sm" })}>
                    Jereo ny filaharana <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
                {!activeEntry && point.queueOpen && point.status === "ACTIVE" ? (
                  <ReserveForm waterPointId={point.id} max={point.maxContainersPerPerson} />
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
