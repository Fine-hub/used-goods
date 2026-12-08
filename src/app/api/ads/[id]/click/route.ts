import { clickAd } from "@/advertising/service";
import { fail } from "@/lib/api";
import { NextResponse } from "next/server";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const dest = await clickAd(id);
    return NextResponse.redirect(dest);
  } catch (error) {
    return fail(error);
  }
}
