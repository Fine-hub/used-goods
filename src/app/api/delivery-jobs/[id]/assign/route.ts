import { fail, ok, readActor, readJson } from "@/lib/api";
import { assignCourier } from "@/order/service";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await readJson<{ courierId: string }>(request);
    return ok({ job: await assignCourier(await readActor(), id, body.courierId) });
  } catch (error) {
    return fail(error);
  }
}
