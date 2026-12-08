import { bindAgentCommunities } from "@/identity/service";
import { fail, ok, readActor, readJson } from "@/lib/api";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await readJson<{ communityIds: string[] }>(request);
    return ok({ user: await bindAgentCommunities(await readActor(), id, body.communityIds) });
  } catch (error) {
    return fail(error);
  }
}
