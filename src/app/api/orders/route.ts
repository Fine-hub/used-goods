import { fail, clientIp, ok, readActor, readJson } from "@/lib/api";
import { listMyOrders, placeOrder } from "@/order/service";
import { assertRateLimit } from "@/security/rate-limit";

export async function GET() {
  try {
    return ok({ orders: await listMyOrders(await readActor()) });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await readActor();
    assertRateLimit("order.create", { ip: clientIp(request), userId: actor?.id });
    const body = await readJson<{ listingId: string; kind?: "view" | "buy" }>(request);
    return ok({ order: await placeOrder(actor, body) }, 201);
  } catch (error) {
    return fail(error);
  }
}
