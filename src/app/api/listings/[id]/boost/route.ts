import { boostListing } from "@/commerce/wallet";
import { fail, ok, readActor, readJson } from "@/lib/api";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await readJson<{ pack: string }>(request);
    return ok({ listing: await boostListing(await readActor(), id, body.pack) });
  } catch (error) {
    return fail(error);
  }
}
