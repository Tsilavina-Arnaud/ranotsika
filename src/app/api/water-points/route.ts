import { NextRequest, NextResponse } from "next/server";
import { getPublicWaterPoints } from "@/features/water-points/queries";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const data = await getPublicWaterPoints({
    search: params.get("search") || undefined,
    region: params.get("region") || undefined,
    district: params.get("district") || undefined,
  });
  return NextResponse.json({ data });
}
