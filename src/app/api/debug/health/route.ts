import { debugRoutesAllowed } from "@/security/production";
import { NextResponse } from "next/server";

export async function GET() {
  if (!debugRoutesAllowed()) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, env: process.env.NODE_ENV });
}
