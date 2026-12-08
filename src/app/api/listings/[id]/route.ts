import { getListingForViewer, updateListing } from "@/listing/service";
import type { ListingInput } from "@/listing/validate";
import { fail, ok, readActor, readJson } from "@/lib/api";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const actor = await readActor();
    return ok({ listing: await getListingForViewer(id, actor) });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const actor = await readActor();
    const body = await readJson<ListingInput>(request);
    return ok({ listing: await updateListing(actor, id, body) });
  } catch (error) {
    return fail(error);
  }
}
