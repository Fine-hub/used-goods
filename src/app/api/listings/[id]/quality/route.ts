import { setListingQuality } from "@/listing/service";
import { fail, ok, readActor, readJson } from "@/lib/api";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await readJson<{ quality: "fine" | "normal" }>(request);
    return ok({ listing: await setListingQuality(await readActor(), id, body.quality) });
  } catch (error) {
    return fail(error);
  }
}
