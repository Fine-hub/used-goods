import { fail, ok, readActor } from "@/lib/api";
import { listCollectors } from "@/recycle/service";
import { requireUser } from "@/security/rbac";

export async function GET() {
  try {
    requireUser(await readActor());
    return ok({ collectors: await listCollectors() });
  } catch (error) {
    return fail(error);
  }
}
