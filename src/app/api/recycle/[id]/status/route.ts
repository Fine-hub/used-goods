import { fail, ok, readActor, readJson } from "@/lib/api";
import { updateRecycleStatus } from "@/recycle/service";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await readJson<{ status: "picked_up" | "recycled" }>(request);
    return ok({ ticket: await updateRecycleStatus(await readActor(), id, body.status) });
  } catch (error) {
    return fail(error);
  }
}
