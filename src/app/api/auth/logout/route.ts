import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { logoutToken } from "@/identity/service";
import { SESSION_COOKIE } from "@/lib/api";

export async function POST() {
  const jar = await cookies();
  await logoutToken(jar.get(SESSION_COOKIE)?.value);
  jar.delete(SESSION_COOKIE);
  return NextResponse.json({ ok: true });
}
