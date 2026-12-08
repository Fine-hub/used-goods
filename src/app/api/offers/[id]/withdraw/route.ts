import { fail, ok, readActor } from "@/lib/api";
import { withdrawOffer } from "@/order/offers";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    return ok({ offer: await withdrawOffer(await readActor(), id) });
  } catch (error) {
    return fail(error);
  }
}