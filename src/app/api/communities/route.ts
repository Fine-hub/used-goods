import { createCommunity } from "@/community/service";
import { fail, ok, readActor, readJson } from "@/lib/api";

export async function POST(request: Request) {
  try {
    const actor = await readActor();
    const body = await readJson<{ cityId: string; name: string; awaitingProperty?: boolean }>(request);
    return ok({ community: await createCommunity(actor, body) }, 201);
  } catch (error) {
    return fail(error);
  }
}
