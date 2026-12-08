import { toPublicUser } from "@/identity/service";
import { fail, ok, readActor } from "@/lib/api";

export async function GET() {
  try {
    const actor = await readActor();
    if (!actor) return ok({ user: null });
    return ok({ user: await toPublicUser(actor.id) });
  } catch (error) {
    return fail(error);
  }
}
