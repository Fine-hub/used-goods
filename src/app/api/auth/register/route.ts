import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { registerUser } from "@/identity/service";
import { fail, clientIp, SESSION_COOKIE } from "@/lib/api";
import { sessionCookieSecure } from "@/security/production";
import { assertRateLimit } from "@/security/rate-limit";

export async function POST(request: Request) {
  try {
    assertRateLimit("register", { ip: clientIp(request) });
    const body = (await request.json()) as { email: string; password: string; name: string; phone?: string };
    const result = await registerUser(body);
    const jar = await cookies();
    jar.set(SESSION_COOKIE, result.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: sessionCookieSecure(),
      path: "/",
      maxAge: 14 * 24 * 60 * 60,
    });
    return NextResponse.json({ user: result.user });
  } catch (error) {
    return fail(error);
  }
}
