export const instant = false;

import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Clock3, Droplets, Info, MapPin, Users } from "lucide-react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serviceDayStart } from "@/lib/format";
import { ACTIVE_ENTRY_STATUSES } from "@/lib/queue";
import { PageHeader, StatCard } from "@/components/shared/page";
import { StatusBadge } from "@/components/shared/status";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { EmptyState } from "@/components/ui/feedback";
import { Pagination } from "@/components/ui/pagination";
import { parsePage } from "@/lib/admin-table";
import { getPublicWaterPointBySlug } from "@/features/water-points/queries";

const PER_PAGE = 15;

export default async function WaterPointDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const point = await getPublicWaterPointBySlug(slug);
  if (!point) notFound();

  const session = await getSession();
  const queueDate = await serviceDayStart();
  const queue = await prisma.queue.findUnique({ where: { waterPointId_queueDate: { waterPointId: point.id, queueDate } } });
  const entries = queue
    ? await prisma.queueEntry.findMany({ where: { queueId: queue.id }, orderBy: { ticketNumber: "asc" }, select: { id: true, ticketNumber: true, status: true, containersCount: true, createdAt: true } })
    : [];
  const waiting = entries.filter((entry) => ACTIVE_ENTRY_STATUSES.includes(entry.status as never)).length;
  const currentPage = parsePage(sp.page);
  const totalPages = Math.max(1, Math.ceil(entries.length / PER_PAGE));
  const pageEntries = entries.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);
  const reservationHref = session?.role === "USER" ? `/app/famandrihana-vaovao?toerana=${point.id}` : "/misoratra-anarana";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <PageHeader
        title={point.name}
        description={`${point.address} • ${point.fokontany}, ${point.commune}, ${point.district}, ${point.region}`}
        breadcrumbs={[{ label: "Fandraisana", href: "/" }, { label: "Toerana rano", href: "/toerana-fakana-rano" }, { label: point.name }]}
        actions={<Badge variant={point.status === "ACTIVE" ? "success" : "warning"}>{point.status === "ACTIVE" ? "Misokatra" : "Mikatona"}</Badge>}
      />

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-6">
          <div className="card-surface overflow-hidden">
            <div className="relative h-64 bg-primary-soft">
              {point.photoUrl ? (
                <Image src={point.photoUrl} alt={point.name} fill sizes="(max-width: 1024px) 100vw, 55vw" className="object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center"><Droplets className="h-20 w-20 text-primary/30" aria-hidden /></div>
              )}
            </div>
            <div className="p-6">
              <h2 className="text-lg font-bold text-heading">Momba ity toerana ity</h2>
              <p className="mt-2 text-sm leading-7 text-muted">{point.description || "Toerana rano voasoratra ao amin’ny sehatra RANOTSIKA."}</p>
              <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
                <div className="flex gap-2.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden /><div><dt className="text-xs text-muted">Adiresy</dt><dd className="font-semibold text-heading">{point.address}</dd></div></div>
                <div className="flex gap-2.5"><Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden /><div><dt className="text-xs text-muted">Ora sy andro</dt><dd className="font-semibold text-heading">{point.openingHours || "Tsy voafaritra"} {point.openingDays ? `• ${point.openingDays}` : ""}</dd></div></div>
                <div className="flex gap-2.5"><Droplets className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden /><div><dt className="text-xs text-muted">Fetra siny</dt><dd className="font-semibold text-heading">{point.maxContainersPerPerson} siny isaky ny olona</dd></div></div>
                <div className="flex gap-2.5"><Users className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden /><div><dt className="text-xs text-muted">Fampiasana</dt><dd className="font-semibold text-heading">Filaharana tokana, an-toerana sy nomerika</dd></div></div>
              </dl>
            </div>
          </div>

          <div className="card-surface p-6">
            <h2 className="text-lg font-bold text-heading">Fitsipika ara-drariny</h2>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-muted">
              <li>• Filaharana iray ho an’ny olona tonga mivantana sy ireo namandrika lavitra.</li>
              <li>• Tsy misy laharam-pahamehana azo avy amin’ny famandrihana.</li>
              <li>• Tsy maintsy tonga ara-batana ianao vao azo karahina, na efa namandrika lavitra.</li>
              <li>• Ny laharana dia omen’ny mpitantana eo an-toerana, ary azo jerena eto ny filaharana.</li>
            </ul>
          </div>
        </div>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3">
            <StatCard label="Miandry anio" value={waiting} />
            <StatCard label="Fetra siny" value={point.maxContainersPerPerson} tone="accent" />
          </div>

          <div className="card-surface p-6">
            <h2 className="text-lg font-bold text-heading">Hamandrika toerana</h2>
            <p className="mt-2 text-sm leading-6 text-muted">Makà laharana mialoha, ary tongava rehefa manakaiky ny anjaranao.</p>
            <Link href={reservationHref} className={`${buttonStyles({ variant: "accent", size: "lg" })} mt-5 w-full`}>
              Hamandrika toerana <ArrowRight className="h-4 w-4" />
            </Link>
            {!session ? <p className="mt-3 text-center text-xs text-muted">Hisoratra anarana na midira vao afaka mamandrika.</p> : null}
          </div>

          <div className="card-surface overflow-hidden">
            <div className="border-b px-6 py-4">
              <h2 className="text-lg font-bold text-heading">Filaharana anio</h2>
              <p className="mt-1 text-xs text-muted">Laharana ihany no aseho eto. Tsy aseho ny anarana sy ny laharan’ny mpanjifa hafa.</p>
            </div>
            <div className="p-4">
              {entries.length === 0 ? (
                <EmptyState description="Tsy mbola misy filaharana anio." />
              ) : (
                <ol className="space-y-2">
                  {pageEntries.map((entry, index) => (
                    <li key={entry.id} className="flex items-center justify-between rounded-xl border bg-background px-4 py-3">
                      <span className="flex items-center gap-3">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary">{(currentPage - 1) * PER_PAGE + index + 1}</span>
                        <span className="font-bold text-heading">{String(entry.ticketNumber).padStart(3, "0")}</span>
                      </span>
                      <span className="flex items-center gap-3 text-xs text-muted"><span>{entry.containersCount} siny</span><StatusBadge status={entry.status} /></span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
            <Pagination page={currentPage} totalPages={totalPages} total={entries.length} pageSize={PER_PAGE} basePath={`/toerana-fakana-rano/${point.slug}`} />
          </div>

          <Alert variant="info">
            <span className="flex items-start gap-2"><Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />Ny famandrihana dia serivisy nomerika, tsy fividianana rano. Mitovy ny filaharana ho an’ny rehetra.</span>
          </Alert>
        </div>
      </div>
    </div>
  );
}
