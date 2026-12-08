import { bindRecyclerCities } from "@/identity/service";
import { fail, ok, readActor, readJson } from "@/lib/api";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await readJson<{ cityIds: string[] }>(request);
    return ok({ user: await bindRecyclerCities(await readActor(), id, body.cityIds) });
  } catch (error) {
    return fail(error);
  }
}
