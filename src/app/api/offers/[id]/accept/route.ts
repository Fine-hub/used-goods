import { fail, ok, readActor } from "@/lib/api";
import { acceptOffer } from "@/order/offers";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    return ok(await acceptOffer(await readActor(), id));
  } catch (error) {
    return fail(error);
  }
}
