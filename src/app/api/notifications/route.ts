import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Tsy nahazo alalana." }, { status: 401 });

  const data = await prisma.notification.findMany({
    where: { userId: session.id },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, type: true, titleMg: true, messageMg: true, isRead: true, createdAt: true },
  });
  return NextResponse.json({ data });
}
