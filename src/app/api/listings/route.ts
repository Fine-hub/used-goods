import { createListing, publicFeed } from "@/listing/service";
import type { ListingInput } from "@/listing/validate";
import { fail, clientIp, ok, readActor, readJson } from "@/lib/api";
import { assertRateLimit } from "@/security/rate-limit";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const listings = await publicFeed({
      cityId: url.searchParams.get("cityId") ?? undefined,
      communityId: url.searchParams.get("communityId") ?? undefined,
      category: url.searchParams.get("category") ?? undefined,
      q: url.searchParams.get("q") ?? undefined,
      quality: url.searchParams.get("quality") ?? undefined,
      sort: url.searchParams.get("sort") ?? undefined,
      maxPriceFen: Number(url.searchParams.get("maxPriceFen") ?? "") || undefined,
      negotiable: url.searchParams.get("negotiable") === "1",
    });
    return ok({ listings });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await readActor();
    assertRateLimit("listing.create", { ip: clientIp(request), userId: actor?.id });
    const body = await readJson<ListingInput>(request);
    return ok({ listing: await createListing(actor, body) }, 201);
  } catch (error) {
    return fail(error);
  }
}
