import { fail, ok, readActor, readJson } from "@/lib/api";
import { assignCollector } from "@/recycle/service";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await readJson<{ collectorId: string }>(request);
    return ok({ ticket: await assignCollector(await readActor(), id, body.collectorId) });
  } catch (error) {
    return fail(error);
  }
}
