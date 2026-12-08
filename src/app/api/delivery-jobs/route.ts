import { fail, ok, readActor } from "@/lib/api";
import { listDeliveryJobs } from "@/order/service";

export async function GET() {
  try {
    return ok({ jobs: await listDeliveryJobs(await readActor()) });
  } catch (error) {
    return fail(error);
  }
}
