"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

export async function markContactReadAction(id: string): Promise<void> {
  await prisma.contactMessage.updateMany({
    where: { id, readAt: null },
    data: { readAt: new Date(), status: "READ" },
  });
  revalidatePath("/admin/kaonty/hafatra");
}

export async function closeContactAction(id: string): Promise<void> {
  await prisma.contactMessage.updateMany({
    where: { id },
    data: { status: "CLOSED" },
  });
  revalidatePath("/admin/kaonty/hafatra");
}