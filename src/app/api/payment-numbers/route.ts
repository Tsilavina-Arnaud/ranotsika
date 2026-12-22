import { NextResponse } from "next/server";
import { getPaymentNumbers } from "@/lib/config";

export async function GET() {
  const data = await getPaymentNumbers();
  return NextResponse.json({ data });
}
