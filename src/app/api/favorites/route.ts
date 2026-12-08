import { listFavorites, toggleFavorite } from "@/commerce/favorites";
import { fail, ok, readActor, readJson } from "@/lib/api";

export async function GET() {
  try {
    return ok({ favorites: await listFavorites(await readActor()) });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await readJson<{ listingId: string }>(request);
    return ok(await toggleFavorite(await readActor(), body.listingId));
  } catch (error) {
    return fail(error);
  }
}
