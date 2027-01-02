import { NextRequest, NextResponse } from "next/server";
import { backfillWaterPointCoordinates } from "@/features/water-points/geocode-backfill";
import { rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/security";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request) ?? "shared";
  const limited = await rateLimit(`geocode-missing:${ip}`, 15, 60_000);
  if (!limited.ok) {
    return NextResponse.json({ updated: [], remaining: 0, rateLimited: true }, { status: 429 });
  }

  const body = (await request.json().catch(() => ({}))) as { q?: string; region?: string; district?: string };
  const result = await backfillWaterPointCoordinates({
    limit: 2,
    search: typeof body.q === "string" ? body.q.slice(0, 120) : undefined,
    region: typeof body.region === "string" ? body.region.slice(0, 120) : undefined,
    district: typeof body.district === "string" ? body.district.slice(0, 120) : undefined,
  });

  return NextResponse.json(result);
}
