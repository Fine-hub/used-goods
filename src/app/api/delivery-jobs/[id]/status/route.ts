import { fail, ok, readActor, readJson } from "@/lib/api";
import { updateJobStatus } from "@/order/service";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await readJson<{ status: "picked_up" | "delivered" }>(request);
    return ok({ job: await updateJobStatus(await readActor(), id, body.status) });
  } catch (error) {
    return fail(error);
  }
}
