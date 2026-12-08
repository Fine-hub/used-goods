import { fail, ok, readActor } from "@/lib/api";
import { confirmOrder } from "@/order/service";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    return ok({ order: await confirmOrder(await readActor(), id) });
  } catch (error) {
    return fail(error);
  }
}
