import { prisma } from "@/lib/prisma";

export async function getManagedWaterPoints(userId: string) {
  return prisma.waterPointManager.findMany({
    where: { userId, waterPoint: { deletedAt: null } },
    include: { waterPoint: true },
    orderBy: { waterPoint: { name: "asc" } },
  });
}

export async function getManagedWaterPointIds(userId: string) {
  const links = await prisma.waterPointManager.findMany({
    where: { userId, waterPoint: { deletedAt: null } },
    select: { waterPointId: true },
  });
  return links.map((link) => link.waterPointId);
}

export async function isManagerAssignedTo(userId: string, waterPointId: string) {
  const count = await prisma.waterPointManager.count({
    where: { userId, waterPointId, waterPoint: { deletedAt: null } },
  });
  return count > 0;
}
