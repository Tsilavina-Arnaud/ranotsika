export const instant = false;

import Link from "next/link";
import { redirect } from "next/navigation";
import { Droplets, MapPin } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getPublicWaterPoints, getRegions } from "@/features/water-points/queries";
import { PageHeader, SectionHeading } from "@/components/shared/page";
import { EmptyState } from "@/components/ui/feedback";
import { buttonStyles } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default async function UserWaterPointsPage() {
  const session = await getSession();
  if (!session) redirect("/miditra");
  if (session.role !== "USER") redirect(session.role === "SUPER_ADMIN" ? "/admin" : "/mpitantana");
  if (session.mustChangePassword) redirect("/ovaina-tenimiafina");

  const [points, regions] = await Promise.all([getPublicWaterPoints(), getRegions()]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Toerana fakana rano"
        description="Jereo ny toerana misokatra, ny isan&apos;ny olona miandry ary ny fepetra fakana rano."
        actions={
          <Link href="/app/famandrihana-vaovao" className={buttonStyles()}>
            Hamandrika laharana
          </Link>
        }
      />

      <section>
        <SectionHeading title="Lisitry ny toerana" description={`${points.length} toerana • ${regions.length} faritra.`} />
        {points.length === 0 ? (
          <div className="mt-5"><EmptyState title="Tsy misy toerana voasoratra" description="Miverina indray rehefa misy toerana vaovao." /></div>
        ) : (
          <div className="mt-5 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {points.map((point) => (
              <div key={point.id} className="card-surface flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-bold text-heading">{point.name}</h3>
                  <Badge variant={point.queueOpen && point.status === "ACTIVE" ? "success" : "warning"}>
                    {point.queueOpen && point.status === "ACTIVE" ? "Misokatra" : "Mikatona"}
                  </Badge>
                </div>
                <p className="mt-2 flex items-start gap-2 text-sm text-muted">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  {point.address}, {point.fokontany}, {point.commune}
                </p>
                <p className="mt-1 text-xs text-muted">{point.region} • {point.district}</p>
                <div className="mt-4 flex items-center justify-between text-sm text-muted">
                  <span className="inline-flex items-center gap-1.5"><Droplets className="h-4 w-4 text-primary" aria-hidden /> Miandry: <strong className="text-heading">{point.waiting}</strong></span>
                  <span>Siny: <strong className="text-heading">{point.maxContainersPerPerson}</strong></span>
                </div>
                <Link href={`/app/toerana-rano/${point.id}`} className={`${buttonStyles({ variant: "secondary", size: "sm" })} mt-5 w-full`}>
                  Hijery ny filaharana
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
