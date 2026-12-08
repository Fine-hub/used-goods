import { fail, ok, readActor } from "@/lib/api";
import { completeOrder } from "@/order/service";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    return ok({ order: await completeOrder(await readActor(), id) });
  } catch (error) {
    return fail(error);
  }
}
