import { type AdInput, createAd, listAds, serveAds } from "@/advertising/service";
import { fail, ok, readActor, readJson } from "@/lib/api";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const placement = url.searchParams.get("placement");
    if (placement) {
      const ads = await serveAds({
        placement,
        cityId: url.searchParams.get("cityId") ?? undefined,
        communityId: url.searchParams.get("communityId") ?? undefined,
      });
      return ok({ ads });
    }
    return ok({ ads: await listAds(await readActor()) });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await readJson<AdInput>(request);
    return ok({ ad: await createAd(await readActor(), body) }, 201);
  } catch (error) {
    return fail(error);
  }
}
