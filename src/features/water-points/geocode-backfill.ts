import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { log } from "@/lib/logger";
import { geocodeWaterPointAddress } from "@/lib/geocoding";

export type WaterPointBackfillResult = {
  updated: Array<{ id: string; latitude: number; longitude: number }>;
  remaining: number;
};

let inFlight: Promise<WaterPointBackfillResult> | null = null;

export async function backfillWaterPointCoordinates(options?: {
  limit?: number;
  search?: string;
  region?: string;
  district?: string;
}): Promise<WaterPointBackfillResult> {
  if (inFlight) return inFlight;

  const limit = Math.min(Math.max(options?.limit ?? 2, 1), 5);

  const run = async (): Promise<WaterPointBackfillResult> => {
    try {
      const baseWhere: Prisma.WaterPointWhereInput = {};
      if (options?.region) baseWhere.region = options.region;
      if (options?.district) baseWhere.district = options.district;
      const term = options?.search?.trim();
      if (term) {
        baseWhere.OR = [
          { name: { contains: term, mode: "insensitive" } },
          { address: { contains: term, mode: "insensitive" } },
          { fokontany: { contains: term, mode: "insensitive" } },
          { commune: { contains: term, mode: "insensitive" } },
          { neighborhood: { contains: term, mode: "insensitive" } },
          { district: { contains: term, mode: "insensitive" } },
        ];
      }

      const where: Prisma.WaterPointWhereInput = {
        deletedAt: null,
        AND: [{ OR: [{ latitude: null }, { longitude: null }] }, baseWhere],
      };

      const points = await prisma.waterPoint.findMany({
        where,
        orderBy: { name: "asc" },
        take: limit,
        select: {
          id: true,
          name: true,
          address: true,
          fokontany: true,
          neighborhood: true,
          commune: true,
          district: true,
          region: true,
        },
      });

      const updated: WaterPointBackfillResult["updated"] = [];
      for (const point of points) {
        try {
          const coords = await geocodeWaterPointAddress(point, { maxAttempts: 3 });
          if (!coords) continue;
          const saved = await prisma.waterPoint.updateMany({
            where: { id: point.id, OR: [{ latitude: null }, { longitude: null }] },
            data: { latitude: coords.latitude, longitude: coords.longitude },
          });
          if (saved.count > 0) {
            updated.push({ id: point.id, latitude: coords.latitude, longitude: coords.longitude });
          }
        } catch (error) {
          log("warn", "water_point_geocode_item_failed", {
            id: point.id,
            message: error instanceof Error ? error.message : "unknown",
          });
        }
      }

      const remaining = await prisma.waterPoint.count({ where });
      return { updated, remaining };
    } catch (error) {
      log("warn", "water_point_geocode_backfill_failed", {
        message: error instanceof Error ? error.message : "unknown",
      });
      return { updated: [], remaining: 0 };
    }
  };

  inFlight = run().finally(() => {
    inFlight = null;
  });
  return inFlight;
}
