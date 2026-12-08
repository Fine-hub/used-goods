import { fail, ok, readActor } from "@/lib/api";
import { listRecycleTickets } from "@/recycle/service";

export async function GET() {
  try {
    return ok({ tickets: await listRecycleTickets(await readActor()) });
  } catch (error) {
    return fail(error);
  }
}
