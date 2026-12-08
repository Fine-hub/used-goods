import { myListings } from "@/listing/service";
import { fail, ok, readActor } from "@/lib/api";

export async function GET() {
  try {
    return ok({ listings: await myListings(await readActor()) });
  } catch (error) {
    return fail(error);
  }
}
