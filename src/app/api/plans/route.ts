import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const data = await prisma.subscriptionPlan.findMany({
    where: { isActive: true },
    orderBy: { priceAriary: "asc" },
    select: { code: true, nameMg: true, descriptionMg: true, priceAriary: true, monthlyQuota: true, durationDays: true },
  });
  return NextResponse.json({ data });
}
