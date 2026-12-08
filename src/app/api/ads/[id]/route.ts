import { type AdInput, updateAd } from "@/advertising/service";
import { fail, ok, readActor, readJson } from "@/lib/api";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await readJson<Partial<AdInput>>(request);
    return ok({ ad: await updateAd(await readActor(), id, body) });
  } catch (error) {
    return fail(error);
  }
}
