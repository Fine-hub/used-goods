import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { actorFromToken } from "@/identity/service";
import { jsonError } from "@/lib/errors";
import type { Actor } from "@/security/rbac";

export const SESSION_COOKIE = "ug_session";

export async function readActor(): Promise<Actor | null> {
  const jar = await cookies();
  return actorFromToken(jar.get(SESSION_COOKIE)?.value);
}

export async function readJson<T>(request: Request): Promise<T> {
  return (await request.json()) as T;
}

export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}

export function ok(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(error: unknown) {
  const { body, status } = jsonError(error);
  return NextResponse.json(body, { status });
}
