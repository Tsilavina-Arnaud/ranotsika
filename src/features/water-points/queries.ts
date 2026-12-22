import { prisma } from "@/lib/prisma";
import { serviceDayStart } from "@/lib/format";
import { waterPointSlug } from "@/lib/slug";

export { slugify, waterPointSlug } from "@/lib/slug";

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
};

async function withQueueInfo(point: {
  id: string;
  name: string;
  slug?: string | null;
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
}) {
  const queueDate = await serviceDayStart();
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
  } satisfies PublicWaterPoint;
}

export async function getPublicWaterPoints(filters?: { search?: string; region?: string; district?: string }) {
  const points = await prisma.waterPoint.findMany({
    where: {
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

export async function getPublicWaterPointBySlug(slug: string) {
  const points = await prisma.waterPoint.findMany({ where: { status: "ACTIVE" }, take: 200 });
  const found = points.find((point) => waterPointSlug(point) === slug);
  return found ? withQueueInfo(found) : null;
}

export async function getPublicWaterPointById(id: string) {
  const point = await prisma.waterPoint.findUnique({ where: { id } });
  if (!point || point.status !== "ACTIVE") return null;
  return withQueueInfo(point);
}

export async function getRegions() {
  const rows = await prisma.waterPoint.findMany({ where: { status: "ACTIVE" }, select: { region: true }, distinct: ["region"], orderBy: { region: "asc" } });
  return rows.map((row) => row.region);
}

export async function getDistricts(region?: string) {
  const rows = await prisma.waterPoint.findMany({
    where: { status: "ACTIVE", ...(region ? { region } : {}) },
    select: { district: true },
    distinct: ["district"],
    orderBy: { district: "asc" },
  });
  return rows.map((row) => row.district);
}
