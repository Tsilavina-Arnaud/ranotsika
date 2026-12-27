import { NextRequest, NextResponse } from "next/server";
import { processPaymentWebhook } from "@/lib/payments/webhook";

export async function POST(request: NextRequest) {
  const raw = await request.text();
  const signature = request.headers.get("x-ranotsika-signature") || "";
  const result = await processPaymentWebhook(raw, signature);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.statusCode });
  return NextResponse.json({ received: true, ...result });
}
