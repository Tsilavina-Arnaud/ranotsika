import { NextResponse } from "next/server";

export async function POST() {
  // TODO: verify Orange Money signature and payload. Do NOT mark payments confirmed without provider verification.
  return NextResponse.json({ received: true, implemented: false }, { status: 202 });
}
