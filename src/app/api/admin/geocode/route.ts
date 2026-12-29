import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { geocodeText } from "@/lib/geocoding";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Tsy nahazo alalana." }, { status: 403 });
  }

  const limited = await rateLimit(`admin-geocode:${session.id}`, 30, 60_000);
  if (!limited.ok) {
    return NextResponse.json({ error: "Tafahoatra ny fangatahana. Andramo vetivety." }, { status: 429 });
  }

  const q = (request.nextUrl.searchParams.get("q") || "").trim();
  if (q.length < 3) {
    return NextResponse.json({ error: "Ampidiro ny adiresy na ny fokontany (farafahakeliny 3 litera)." }, { status: 400 });
  }

  const result = await geocodeText(q.slice(0, 200));
  if (!result) {
    return NextResponse.json({ error: "Tsy hita io toerana io. Andramo adiresy, fokontany ary distrika mazava kokoa." }, { status: 404 });
  }

  return NextResponse.json(result);
}
