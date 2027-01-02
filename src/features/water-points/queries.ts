import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getBookingDay } from "@/lib/booking-day";
import { ACTIVE_ENTRY_STATUSES } from "@/lib/queue";
import { waterPointSlug } from "@/lib/slug";

export { slugify, waterPointSlug } from "@/lib/slug";

function detectKind(kind: string | null | undefined, name: string, description: string | null): "PUMP" | "WATER_POINT" {
  if (kind === "PUMP" || kind === "WATER_POINT") return kind;
  const hay = `${name} ${description ?? ""}`.toLowerCase();
  return /(\bpompe\b|\bpump\b|paompy|forage)/.test(hay) ? "PUMP" : "WATER_POINT";
}

export type PublicWaterPoint = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  address: string;
  region: string;
  district: string;
  commune: string;
  fokontany: string;
  latitude: number | null;
  longitude: number | null;
  photoUrl: string | null;
  openingHours: string | null;
  openingDays: string | null;
  maxContainersPerPerson: number;
  status: string;
  waiting: number;
  queueOpen: boolean;
  kind: "PUMP" | "WATER_POINT";
};

type WaterPointRow = {
  id: string;
  name: string;
  slug?: string | null;
  description: string | null;
  kind?: "PUMP" | "WATER_POINT" | string | null;
  address: string;
  region: string;
  district: string;
  commune: string;
  fokontany: string;
  latitude: number | null;
  longitude: number | null;
  photoUrl: string | null;
  openingHours: string | null;
  openingDays: string | null;
  maxContainersPerPerson: number;
  status: string;
};

async function withQueueInfo(point: WaterPointRow) {
  const { queueDate } = await getBookingDay();
  const queue = await prisma.queue.findUnique({ where: { waterPointId_queueDate: { waterPointId: point.id, queueDate } } });
  const waiting = queue
    ? await prisma.queueEntry.count({
        where: { queueId: queue.id, status: { in: ["WAITING", "NOTIFIED", "NOTIFYING", "APPROACHING", "PRESENT", "SERVING"] as never } },
      })
    : 0;
  return {
    ...point,
    slug: waterPointSlug(point),
    waiting,
    queueOpen: queue?.isOpen ?? true,
    kind: detectKind(point.kind, point.name, point.description),
  } satisfies PublicWaterPoint;
}

export async function getPublicWaterPoints(filters?: { search?: string; region?: string; district?: string }) {
  const points = await prisma.waterPoint.findMany({
    where: {
      deletedAt: null,
      status: "ACTIVE",
      ...(filters?.region ? { region: { contains: filters.region, mode: "insensitive" } } : {}),
      ...(filters?.district ? { district: { contains: filters.district, mode: "insensitive" } } : {}),
      ...(filters?.search
        ? {
            OR: [
              { name: { contains: filters.search, mode: "insensitive" } },
              { address: { contains: filters.search, mode: "insensitive" } },
              { fokontany: { contains: filters.search, mode: "insensitive" } },
              { commune: { contains: filters.search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { name: "asc" },
    take: 50,
  });
  return Promise.all(points.map(withQueueInfo));
}

export type PublicWaterPointsPage = {
  points: PublicWaterPoint[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export async function getPagedPublicWaterPoints(filters?: {
  search?: string;
  kind?: "WATER_POINT" | "PUMP";
  page?: number;
  pageSize?: number;
}): Promise<PublicWaterPointsPage> {
  const search = filters?.search?.trim().slice(0, 100) || undefined;
  const pageSize = Math.min(24, Math.max(1, filters?.pageSize ?? 6));
  const page = Math.max(1, filters?.page ?? 1);
  const where: Prisma.WaterPointWhereInput = {
    deletedAt: null,
    status: "ACTIVE",
    ...(filters?.kind ? { kind: filters.kind } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { description: { contains: search, mode: "insensitive" } },
            { address: { contains: search, mode: "insensitive" } },
            { fokontany: { contains: search, mode: "insensitive" } },
            { commune: { contains: search, mode: "insensitive" } },
            { district: { contains: search, mode: "insensitive" } },
            { region: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const { queueDate } = await getBookingDay();
  return prisma.$transaction(async (tx) => {
    const total = await tx.waterPoint.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const currentPage = Math.min(page, totalPages);
    const rows = await tx.waterPoint.findMany({
      where,
      orderBy: { name: "asc" },
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
    });
    const queues = rows.length
      ? await tx.queue.findMany({
          where: { queueDate, waterPointId: { in: rows.map((row) => row.id) } },
          select: { id: true, waterPointId: true, isOpen: true },
        })
      : [];
    const waitingByQueue = queues.length
      ? await tx.queueEntry.groupBy({
          by: ["queueId"],
          where: { queueId: { in: queues.map((queue) => queue.id) }, status: { in: ACTIVE_ENTRY_STATUSES } },
          _count: { _all: true },
        })
      : [];
    const waitingCount = new Map(waitingByQueue.map((row) => [row.queueId, row._count._all]));
    const queueByPoint = new Map(queues.map((queue) => [queue.waterPointId, queue]));
    const points: PublicWaterPoint[] = rows.map((point) => {
      const queue = queueByPoint.get(point.id);
      return {
        ...point,
        slug: waterPointSlug(point),
        waiting: queue ? (waitingCount.get(queue.id) ?? 0) : 0,
        queueOpen: queue?.isOpen ?? true,
        kind: detectKind(point.kind, point.name, point.description),
      } satisfies PublicWaterPoint;
    });
    return { points, total, page: currentPage, pageSize, totalPages };
  });
}

export async function getPublicWaterPointBySlug(slug: string) {
  const points = await prisma.waterPoint.findMany({ where: { deletedAt: null, status: "ACTIVE" }, take: 200 });
  const found = points.find((point) => waterPointSlug(point) === slug);
  return found ? withQueueInfo(found) : null;
}

export async function getPublicWaterPointById(id: string) {
  const point = await prisma.waterPoint.findUnique({ where: { id } });
  if (!point || point.deletedAt || point.status !== "ACTIVE") return null;
  return withQueueInfo(point);
}

export async function getRegions() {
  const rows = await prisma.waterPoint.findMany({ where: { deletedAt: null, status: "ACTIVE" }, select: { region: true }, distinct: ["region"], orderBy: { region: "asc" } });
  return rows.map((row) => row.region);
}

export async function getDistricts(region?: string) {
  const rows = await prisma.waterPoint.findMany({
    where: { deletedAt: null, status: "ACTIVE", ...(region ? { region } : {}) },
    select: { district: true },
    distinct: ["district"],
    orderBy: { district: "asc" },
  });
  return rows.map((row) => row.district);
}
