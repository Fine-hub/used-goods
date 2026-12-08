import { fail, ok, readActor, readJson } from "@/lib/api";
import { quoteRecycle } from "@/recycle/service";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await readJson<{ quoteFen: number }>(request);
    return ok({ ticket: await quoteRecycle(await readActor(), id, body.quoteFen) });
  } catch (error) {
    return fail(error);
  }
}
