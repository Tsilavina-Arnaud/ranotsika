export const instant = false;

import Link from "next/link";
import { after } from "next/server";
import { Droplets, ExternalLink } from "lucide-react";
import { Prisma, WaterPointKind, WaterPointStatus } from "@prisma/client";
import { requireSuperAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { serviceDayStart } from "@/lib/format";
import {
  parseDirection,
  parsePage,
  parsePageSize,
  parseSort,
  type AdminQuery,
} from "@/lib/admin-table";
import { PageHeader, SectionHeading, StatCard } from "@/components/shared/page";
import { StatusBadge } from "@/components/shared/status";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/feedback";
import { buttonStyles } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { FilterBar, FilterInput, FilterSelect } from "@/components/admin/filter-bar";
import { SortableHeader } from "@/components/admin/sortable-header";
import { ConfirmDeleteModal, CrudCreateButton, CrudEditTrigger, CrudModal, CrudViewTrigger } from "@/components/admin/crud-ui";
import { setWaterPointStatusAction, deleteWaterPointAction } from "../actions";
import { CreateWaterPointForm } from "./create-form";
import { AssignManagerForm } from "./assign-manager-form";
import { EditWaterPointForm } from "./edit-water-point-form";
import { backfillWaterPointCoordinates } from "@/features/water-points/geocode-backfill";

const BASE_PATH = "/admin/toerana-rano";
const statuses = [
  { value: "ACTIVE", label: "Ampandehano" },
  { value: "TEMP_CLOSED", label: "Akatona vetivety" },
  { value: "SUSPENDED", label: "Atsaharo" },
] as const;
const kinds = [
  { value: "WATER_POINT", label: "Toerana rano" },
  { value: "PUMP", label: "Pompe" },
] as const;
const sortOptions = [
  { value: "createdAt", label: "Daty famoronana" },
  { value: "name", label: "Anarana" },
  { value: "status", label: "Sata" },
  { value: "region", label: "Faritra" },
] as const;
const sortColumns = sortOptions.map((item) => item.value);

type SearchParams = {
  q?: string;
  status?: string;
  kind?: string;
  region?: string;
  district?: string;
  fokontany?: string;
  manager?: string;
  sort?: string;
  dir?: string;
  page?: string;
  pageSize?: string;
};

export default async function AdminWaterPointsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireSuperAdmin();
  const params = await searchParams;
  const q = (params.q || "").trim();
  const status = statuses.some((s) => s.value === params.status) ? (params.status as WaterPointStatus) : "";
  const kind = kinds.some((k) => k.value === params.kind) ? (params.kind as WaterPointKind) : "";
  const region = (params.region || "").trim();
  const district = (params.district || "").trim();
  const fokontany = (params.fokontany || "").trim();
  const manager = (params.manager || "").trim();
  const sort = parseSort(params.sort, sortColumns, "createdAt");
  const direction = parseDirection(params.dir);
  const currentPage = parsePage(params.page);
  const perPage = parsePageSize(params.pageSize);
  const query: AdminQuery = { q, status, kind, region, district, fokontany, manager, sort, dir: direction, pageSize: String(perPage) };

  const where: Prisma.WaterPointWhereInput = { deletedAt: null };
  if (status) where.status = status;
  if (kind) where.kind = kind;
  if (region) where.region = { equals: region, mode: "insensitive" };
  if (district) where.district = { equals: district, mode: "insensitive" };
  if (fokontany) where.fokontany = { contains: fokontany, mode: "insensitive" };
  if (manager) {
    where.OR = [
      { managerPhone: { contains: manager } },
      { managers: { some: { user: { fullName: { contains: manager, mode: "insensitive" } } } } },
      { managers: { some: { user: { phone: { contains: manager } } } } },
    ];
  }
  if (q) {
    where.AND = [{
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { address: { contains: q, mode: "insensitive" } },
        { region: { contains: q, mode: "insensitive" } },
        { district: { contains: q, mode: "insensitive" } },
        { commune: { contains: q, mode: "insensitive" } },
        { fokontany: { contains: q, mode: "insensitive" } },
        { neighborhood: { contains: q, mode: "insensitive" } },
        { managerPhone: { contains: q } },
        { managers: { some: { user: { fullName: { contains: q, mode: "insensitive" } } } } },
        { managers: { some: { user: { phone: { contains: q } } } } },
      ],
    }];
  }

  const orderBy: Prisma.WaterPointOrderByWithRelationInput =
    sort === "name" ? { name: direction }
      : sort === "status" ? { status: direction }
        : sort === "region" ? { region: direction }
          : { createdAt: direction };

  const [points, total, activeCount, allRegions, allDistricts, managers, today, totalAll, assignablePoints] = await Promise.all([
    prisma.waterPoint.findMany({
      where,
      orderBy,
      skip: (currentPage - 1) * perPage,
      take: perPage,
      include: { managers: { include: { user: { select: { id: true, fullName: true, phone: true } } } } },
    }),
    prisma.waterPoint.count({ where }),
    prisma.waterPoint.count({ where: { ...where, status: "ACTIVE" } }),
    prisma.waterPoint.findMany({ where: { deletedAt: null }, distinct: ["region"], select: { region: true }, orderBy: { region: "asc" } }),
    prisma.waterPoint.findMany({ where: { deletedAt: null }, distinct: ["district"], select: { district: true }, orderBy: { district: "asc" } }),
    prisma.user.findMany({ where: { role: "MANAGER", deletedAt: null }, select: { id: true, fullName: true, phone: true }, orderBy: { fullName: "asc" } }),
    serviceDayStart(),
    prisma.waterPoint.count({ where: { deletedAt: null } }),
    prisma.waterPoint.findMany({ where: { deletedAt: null }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  const queues = await prisma.queue.findMany({
    where: { queueDate: today, waterPointId: { in: points.map((point) => point.id) } },
    select: { waterPointId: true, isOpen: true, nextTicketNo: true },
  });
  const queueMap = new Map(queues.map((queue) => [queue.waterPointId, queue]));
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const activeFilterCount = [status, kind, region, district, fokontany, manager].filter(Boolean).length;
  const regionOptions = [{ value: "", label: "Faritra rehetra" }, ...allRegions.map((item) => ({ value: item.region, label: item.region }))];
  const districtOptions = [{ value: "", label: "Distrika rehetra" }, ...allDistricts.map((item) => ({ value: item.district, label: item.district }))];
  const managerOptions = [{ value: "", label: "Tompon'andraikitra rehetra" }, ...managers.map((item) => ({ value: item.phone, label: `${item.fullName} (${item.phone})` }))];

  after(() => backfillWaterPointCoordinates({ limit: 2, search: q || undefined, region: region || undefined, district: district || undefined }));

  return (
    <div className="space-y-8">
      <PageHeader
        title="Toerana fakana rano"
        description="Tantano amin'ny latabatra ny toerana rehetra: fikarohana mandroso, fanovana ary famafana."
        actions={
          <>
            <CrudCreateButton label="Toerana vaovao" title="Toerana rano vaovao" description="Ny tompon'andraikitra dia hamorona kaonty amin'ity toerana ity.">
              <CreateWaterPointForm />
            </CrudCreateButton>
            <CrudModal label="Tendry tompon'andraikitra" ariaLabel="Tendry tompon'andraikitra" icon={<Droplets className="h-4 w-4" />} variant="outline" size="md" title="Fanendry tompon'andraikitra" description="Ampifandraiso amin'ny toerana efa misy ny tompon'andraikitra iray.">
              {assignablePoints.length === 0 ? (
                <EmptyState title="Tsy mbola misy toerana" description="Hamorona toerana rano aloha." />
              ) : (
                <AssignManagerForm waterPoints={assignablePoints} />
              )}
            </CrudModal>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Toerana rehetra" value={totalAll} icon={<Droplets className="h-4 w-4" />} />
        <StatCard label="Mifanaraka amin'ny sivana" value={total} tone="accent" />
        <StatCard label="Miasa" value={activeCount} tone="success" />
        <StatCard label="Mikatona" value={total - activeCount} tone="warning" />
      </div>

      <FilterBar
        basePath={BASE_PATH}
        q={q}
        searchPlaceholder="Anarana, adiresy, fokontany na tompon'andraikitra"
        activeFilterCount={activeFilterCount}
        sort={sort}
        direction={direction}
        sortOptions={sortOptions.map((item) => ({ ...item }))}
        pageSize={perPage}
        quick={<FilterSelect name="status" label="Sata" defaultValue={status} options={[{ value: "", label: "Sata rehetra" }, ...statuses.map((item) => ({ ...item }))]} className="w-44" />}
        advanced={
          <>
            <FilterSelect name="kind" label="Karazana" defaultValue={kind} options={[{ value: "", label: "Karazana rehetra" }, ...kinds.map((item) => ({ ...item }))]} />
            <FilterSelect name="region" label="Faritra" defaultValue={region} options={regionOptions} />
            <FilterSelect name="district" label="Distrika" defaultValue={district} options={districtOptions} />
            <FilterSelect name="manager" label="Tompon'andraikitra" defaultValue={manager} options={managerOptions} />
            <FilterInput name="fokontany" label="Fokontany" defaultValue={fokontany} placeholder="Ohatra: Ambohidratrimo" />
          </>
        }
      />

      <section>
        <SectionHeading title="Lisitry ny toerana rano" description="Ny filaharana aseho dia ho an'ny andro RANOTSIKA ankehitriny." />
        {points.length === 0 ? (
          <div className="mt-5">
            <EmptyState title="Tsy misy toerana mifanaraka" description="Ovay ny fikarohana na ny sivana, na mamorona toerana vaovao." />
          </div>
        ) : (
          <div className="card-surface mt-5 overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead className="border-b bg-surface-alt text-[11px] uppercase tracking-[0.06em] text-muted">
                <tr>
                  <th className="px-4 py-3"><SortableHeader label="Toerana" column="name" sort={sort} direction={direction} basePath={BASE_PATH} query={query} /></th>
                  <th className="px-4 py-3">Adiresy & fokontany</th>
                  <th className="px-4 py-3"><SortableHeader label="Faritra" column="region" sort={sort} direction={direction} basePath={BASE_PATH} query={query} /></th>
                  <th className="px-4 py-3">Tompon’andraikitra</th>
                  <th className="px-4 py-3">Filaharana anio</th>
                  <th className="px-4 py-3"><SortableHeader label="Sata" column="status" sort={sort} direction={direction} basePath={BASE_PATH} query={query} /></th>
                  <th className="px-4 py-3 text-right">Hetsika</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {points.map((point) => {
                  const queue = queueMap.get(point.id);
                  const managers = point.managers.map((link) => link.user.fullName);
                  const editable = {
                    id: point.id,
                    name: point.name,
                    description: point.description,
                    kind: point.kind,
                    status: point.status,
                    managerPhone: point.managerPhone,
                    address: point.address,
                    region: point.region,
                    district: point.district,
                    commune: point.commune,
                    fokontany: point.fokontany,
                    neighborhood: point.neighborhood,
                    latitude: point.latitude,
                    longitude: point.longitude,
                    maxContainersPerPerson: point.maxContainersPerPerson,
                    openingHours: point.openingHours,
                    openingDays: point.openingDays,
                    averageServiceMinutes: point.averageServiceMinutes,
                    gracePeriodMinutes: point.gracePeriodMinutes,
                  };
                  return (
                    <tr key={point.id} className="hover:bg-primary-soft/30">
                      <td className="max-w-[220px] px-4 py-3">
                        <p className="truncate font-semibold text-heading" title={point.name}>{point.name}</p>
                        <p className="mt-0.5 text-[11px] text-muted">{point.kind === "PUMP" ? "Pompe" : "Toerana rano"} • Siny: {point.maxContainersPerPerson}</p>
                      </td>
                      <td className="max-w-[200px] px-4 py-3">
                        <p className="truncate text-xs text-foreground" title={point.address}>{point.address}</p>
                        <p className="truncate text-[11px] text-muted" title={`${point.fokontany} • ${point.neighborhood}`}>{point.fokontany} • {point.neighborhood}</p>
                      </td>
                      <td className="max-w-[160px] px-4 py-3">
                        <p className="truncate text-xs text-foreground" title={point.region}>{point.region}</p>
                        <p className="truncate text-[11px] text-muted" title={point.district}>{point.district}</p>
                      </td>
                      <td className="max-w-[180px] px-4 py-3">
                        <p className="truncate text-xs text-foreground" title={managers.join(", ")}>{managers.join(", ") || "Tsy voatendry"}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-muted">
                        <p className={queue?.isOpen === false ? "text-danger" : "text-success"}>{queue?.isOpen === false ? "Mikatona" : "Misokatra"}</p>
                        <p className="text-[11px]">Laharana: <strong className="text-heading">{queue?.nextTicketNo ?? 1}</strong></p>
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={point.status} /></td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <CrudViewTrigger ariaLabel={`Hijery ${point.name}`} title={point.name} description="Tsipiriany sy fanaraha-maso ny toerana">
                            <div className="space-y-4 text-sm">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge variant={point.kind === "PUMP" ? "info" : "neutral"}>{point.kind === "PUMP" ? "Pompe" : "Toerana rano"}</Badge>
                                <StatusBadge status={point.status} />
                              </div>
                              {point.description ? <p className="text-muted">{point.description}</p> : null}
                              <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
                                <div><dt className="text-xs text-muted">Adiresy</dt><dd className="font-medium text-heading">{point.address}</dd></div>
                                <div><dt className="text-xs text-muted">Faritra / Distrika</dt><dd className="font-medium text-heading">{point.region} • {point.district}</dd></div>
                                <div><dt className="text-xs text-muted">Kaominina / Fokontany</dt><dd className="font-medium text-heading">{point.commune} • {point.fokontany} • {point.neighborhood}</dd></div>
                                <div><dt className="text-xs text-muted">Tompon’andraikitra</dt><dd className="font-medium text-heading">{managers.join(", ") || "Tsy voatendry"}</dd></div>
                                <div><dt className="text-xs text-muted">Ora / Andro</dt><dd className="font-medium text-heading">{point.openingHours || "-"} • {point.openingDays || "-"}</dd></div>
                                <div><dt className="text-xs text-muted">Siny / Faharetana</dt><dd className="font-medium text-heading">{point.maxContainersPerPerson} siny • {point.gracePeriodMinutes} min</dd></div>
                                <div><dt className="text-xs text-muted">Filaharana anio</dt><dd className="font-medium text-heading">{queue?.isOpen === false ? "Mikatona" : "Misokatra"} • Laharana {queue?.nextTicketNo ?? 1}</dd></div>
                                <div><dt className="text-xs text-muted">Toerana amin’ny sarintany</dt><dd className="font-medium text-heading">{point.latitude ?? "-"}, {point.longitude ?? "-"}</dd></div>
                              </dl>
                              <div className="flex flex-wrap items-center gap-2 border-t pt-4">
                                {statuses.map((item) => (
                                  <form key={item.value} action={setWaterPointStatusAction}>
                                    <input type="hidden" name="id" value={point.id} />
                                    <input type="hidden" name="status" value={item.value} />
                                    <button type="submit" className={buttonStyles({ variant: point.status === item.value ? "primary" : "outline", size: "sm" })}>
                                      {item.label}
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
                          </CrudViewTrigger>
                          <CrudEditTrigger ariaLabel={`Hanova ${point.name}`} title="Hanova ny toerana rano" description={point.name}>
                            <EditWaterPointForm point={editable} />
                          </CrudEditTrigger>
                          <ConfirmDeleteModal action={deleteWaterPointAction.bind(null, point.id)} entityName={point.name} ariaLabel={`Hamafa ${point.name}`} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              total={total}
              pageSize={perPage}
              basePath={BASE_PATH}
              searchParams={{ ...query, page: undefined }}
            />
          </div>
        )}
      </section>
    </div>
  );
}
