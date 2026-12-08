import { fail, ok, readActor } from "@/lib/api";
import { listCouriers } from "@/order/service";
import { requireUser } from "@/security/rbac";

export async function GET() {
  try {
    requireUser(await readActor());
    return ok({ couriers: await listCouriers() });
  } catch (error) {
    return fail(error);
  }
}
