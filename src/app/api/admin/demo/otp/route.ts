import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { assertSimulationAllowed, env } from "@/lib/env";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    assertSimulationAllowed();
  } catch {
    return NextResponse.json({ error: "Simulation disabled" }, { status: 404 });
  }
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") return NextResponse.json({ error: "Tsy nahazo alalana." }, { status: 403 });
  if (!env.OTP_DEV_EXPOSE) return NextResponse.json({ data: [] });

  const phone = request.nextUrl.searchParams.get("phone");
  const user = phone ? await prisma.user.findUnique({ where: { phone } }) : null;
  const outbox = await prisma.notificationOutbox.findMany({
    where: user ? { userId: user.id, channel: { in: ["SMS", "WHATSAPP", "PUSH"] } } : { channel: { in: ["SMS", "WHATSAPP", "PUSH"] } },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: { logs: true },
  });
  return NextResponse.json({ data: outbox });
}
