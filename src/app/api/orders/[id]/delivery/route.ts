import { fail, ok, readActor, readJson } from "@/lib/api";
import { createDeliveryJob } from "@/order/service";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await readJson<{ dropoffText: string; feeNote?: string; dropoffCommunityId?: string; courierId?: string }>(request);
    return ok({ job: await createDeliveryJob(await readActor(), id, body) }, 201);
  } catch (error) {
    return fail(error);
  }
}
