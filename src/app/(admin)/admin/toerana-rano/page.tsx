export const instant = false;

import Link from "next/link";
import { Droplets, ExternalLink, MapPin } from "lucide-react";
import { requireSuperAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { serviceDayStart } from "@/lib/format";
import { PageHeader, SectionHeading, StatCard } from "@/components/shared/page";
import { StatusBadge } from "@/components/shared/status";
import { EmptyState } from "@/components/ui/feedback";
import { buttonStyles } from "@/components/ui/button";
import { setWaterPointStatusAction } from "../actions";
import { CreateWaterPointForm } from "./create-form";
import { AssignManagerForm } from "./assign-manager-form";

const statuses = [
  { value: "ACTIVE", label: "Ampandehano" },
  { value: "TEMP_CLOSED", label: "Akatona vetivety" },
  { value: "SUSPENDED", label: "Atsaharo" },
] as const;

export default async function AdminWaterPointsPage() {
  await requireSuperAdmin();
  const points = await prisma.waterPoint.findMany({
    orderBy: { createdAt: "desc" },
    include: { managers: { include: { user: true } } },
  });
  const today = await serviceDayStart();
  const queues = await prisma.queue.findMany({
    where: { queueDate: today, waterPointId: { in: points.map((point) => point.id) } },
    select: { waterPointId: true, isOpen: true, nextTicketNo: true },
  });
  const queueMap = new Map(queues.map((queue) => [queue.waterPointId, queue]));

  return (
    <div className="space-y-8">
      <PageHeader
        title="Toerana fakana rano"
        description="Ampio toerana vaovao, tendry tompon'andraikitra ary tantano ny satan'ny toerana rehetra."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Toerana rehetra" value={points.length} icon={<Droplets className="h-4 w-4" />} />
        <StatCard label="Miasa" value={points.filter((point) => point.status === "ACTIVE").length} tone="success" />
        <StatCard label="Mikatona" value={points.filter((point) => point.status !== "ACTIVE").length} tone="warning" />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card-surface p-5 sm:p-6">
          <SectionHeading title="Toerana vaovao" description="Ny tompon'andraikitra dia hamorona kaonty amin'ity toerana ity." />
          <CreateWaterPointForm />
        </section>
        <section className="card-surface p-5 sm:p-6">
          <SectionHeading title="Fanendry tompon'andraikitra" description="Ampifandraiso amin'ny toerana efa misy ny tompon'andraikitra iray." />
          {points.length === 0 ? (
            <div className="mt-5"><EmptyState title="Tsy mbola misy toerana" description="Hamorona toerana rano aloha." /></div>
          ) : (
            <AssignManagerForm waterPoints={points.map((point) => ({ id: point.id, name: point.name }))} />
          )}
        </section>
      </div>

      <section>
        <SectionHeading
          title="Lisitry ny toerana rano"
          description="Ny filaharana aseho dia ho an'ny andro RANOTSIKA ankehitriny."
        />
        {points.length === 0 ? (
          <div className="mt-5">
            <EmptyState title="Tsy mbola misy toerana rano" description="Ampidiro ny toerana voalohany amin'ny alalan'ny taratasy etsy ambony." />
          </div>
        ) : (
          <div className="mt-5 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {points.map((point) => {
              const queue = queueMap.get(point.id);
              const managers = point.managers.map((link) => link.user.fullName);
              return (
                <div key={point.id} className="card-surface flex flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-heading">{point.name}</h3>
                      <p className="mt-1 flex items-start gap-1.5 text-sm text-muted">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                        {point.address}
                      </p>
                    </div>
                    <StatusBadge status={point.status} />
                  </div>
                  <p className="mt-2 text-xs text-muted">{point.fokontany} • {point.neighborhood} • Siny: {point.maxContainersPerPerson}</p>
                  <p className="mt-1 text-xs text-muted">Tompon&apos;andraikitra: {managers.join(", ") || "Tsy voatendry"}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-background px-3 py-2 text-xs text-muted">
                    <span>Filaharana anio: <strong className="text-heading">{queue?.isOpen === false ? "Mikatona" : "Misokatra"}</strong></span>
                    <span>• Laharana manaraka: <strong className="text-heading">{queue?.nextTicketNo ?? 1}</strong></span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2 border-t pt-4">
                    {statuses.map((status) => (
                      <form key={status.value} action={setWaterPointStatusAction}>
                        <input type="hidden" name="id" value={point.id} />
                        <input type="hidden" name="status" value={status.value} />
                        <button
                          type="submit"
                          className={buttonStyles({
                            variant: point.status === status.value ? "primary" : "outline",
                            size: "sm",
                          })}
                        >
                          {status.label}
                        </button>
                      </form>
                    ))}
                    {point.slug ? (
                      <Link href={`/toerana-fakana-rano/${point.slug}`} className={buttonStyles({ variant: "ghost", size: "sm" })}>
                        Hiseho <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    ) : null}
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
