export const instant = false;

import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CheckCircle2, Clock3, Droplets, UserX } from "lucide-react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serviceDayStart } from "@/lib/format";
import { ACTIVE_ENTRY_STATUSES } from "@/lib/queue";
import { PageHeader, SectionHeading, StatCard } from "@/components/shared/page";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/feedback";
import { buttonStyles } from "@/components/ui/button";

export default async function ManagerDashboardPage() {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "MANAGER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/app");
  if (session.mustChangePassword) redirect("/ovaina-tenimiafina");

  const managed = await prisma.waterPointManager.findMany({
    where: { userId: session.id },
    include: { waterPoint: true },
    orderBy: { waterPoint: { name: "asc" } },
  });
  const ids = managed.map((link) => link.waterPointId);
  const queueDate = await serviceDayStart();

  const [activeCount, doneCount, skippedCount] = ids.length
    ? await Promise.all([
        prisma.queueEntry.count({
          where: { waterPointId: { in: ids }, queue: { queueDate }, status: { in: ACTIVE_ENTRY_STATUSES } },
        }),
        prisma.queueEntry.count({
          where: { waterPointId: { in: ids }, queue: { queueDate }, status: { in: ["COMPLETED", "DONE"] } },
        }),
        prisma.queueEntry.count({
          where: { waterPointId: { in: ids }, queue: { queueDate }, status: { in: ["SKIPPED", "ABSENT"] } },
        }),
      ])
    : [0, 0, 0];

  const queueStates = await Promise.all(
    ids.map(async (waterPointId) => {
      const queue = await prisma.queue.findUnique({
        where: { waterPointId_queueDate: { waterPointId, queueDate } },
        select: { isOpen: true, nextTicketNo: true },
      });
      return { waterPointId, queue };
    }),
  );
  const queueMap = new Map(queueStates.map((state) => [state.waterPointId, state.queue]));

  return (
    <div className="space-y-8">
      <PageHeader
        title="Tontonana fanaraha-maso"
        description="Fitantanana ny filaharana amin&apos;ny toerana fakana rano iandraiketanao."
        actions={
          <Link href="/mpitantana/filaharana" className={buttonStyles()}>
            Sokafy ny filaharana <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Toerana iandraiketana" value={managed.length} icon={<Droplets className="h-4 w-4" />} />
        <StatCard label="Mavitrika anio" value={activeCount} icon={<Clock3 className="h-4 w-4" />} tone="accent" />
        <StatCard label="Vita anio" value={doneCount} icon={<CheckCircle2 className="h-4 w-4" />} tone="success" />
        <StatCard label="Tsy tonga" value={skippedCount} icon={<UserX className="h-4 w-4" />} tone="warning" />
      </div>

      <section>
        <SectionHeading title="Toerana fakana rano" description="Safidio toerana hitantana ny filaharana androany." />
        {managed.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              title="Tsy mbola misy toerana voatendry"
              description="Mangataha amin&apos;ny mpitantana ambony hampifandray ny kaontinao amin&apos;ny toerana fakana rano."
            />
          </div>
        ) : (
          <div className="mt-5 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {managed.map((link) => {
              const queue = queueMap.get(link.waterPointId);
              return (
                <div key={link.id} className="card-surface p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-heading">{link.waterPoint.name}</h3>
                      <p className="mt-1 text-sm text-muted">{link.waterPoint.address}</p>
                      <p className="mt-1 text-xs text-muted">{link.waterPoint.fokontany} • Siny: {link.waterPoint.maxContainersPerPerson}</p>
                    </div>
                    <StatusBadge status={link.waterPoint.status} />
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-3 border-t pt-4">
                    <span className="text-xs text-muted">
                      Filaharana: <strong className="text-heading">{queue?.isOpen === false ? "Mikatona" : "Misokatra"}</strong>
                    </span>
                    <Link href={`/mpitantana/filaharana?wp=${link.waterPointId}`} className={buttonStyles({ variant: "secondary", size: "sm" })}>
                      Hitantana
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
