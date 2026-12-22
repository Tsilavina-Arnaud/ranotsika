import { NextResponse } from "next/server";
import { getPublicWaterPointById, getPublicWaterPointBySlug } from "@/features/water-points/queries";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const point = (await getPublicWaterPointById(id)) || (await getPublicWaterPointBySlug(id));
  if (!point) return NextResponse.json({ error: "Toerana tsy hita." }, { status: 404 });
  return NextResponse.json({ data: point });
}
