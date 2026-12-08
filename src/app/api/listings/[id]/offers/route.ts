import { fail, clientIp, ok, readActor, readJson } from "@/lib/api";
import { placeOffer } from "@/order/offers";
import { assertRateLimit } from "@/security/rate-limit";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const actor = await readActor();
    assertRateLimit("offer.create", { ip: clientIp(request), userId: actor?.id });
    const body = await readJson<{ amountFen: number }>(request);
    return ok({ offer: await placeOffer(actor, id, body.amountFen) }, 201);
  } catch (error) {
    return fail(error);
  }
}
