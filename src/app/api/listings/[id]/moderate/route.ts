import { moderateListing } from "@/listing/service";
import { fail, ok, readActor, readJson } from "@/lib/api";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await readJson<{ action: "approve" | "reject"; reason?: string; quality?: "fine" | "normal" }>(request);
    return ok({ listing: await moderateListing(await readActor(), id, body.action, body.reason, body.quality) });
  } catch (error) {
    return fail(error);
  }
}
