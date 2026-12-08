import { commerceDashboard } from "@/commerce/ledger";
import { BOOST_PACKS, CATEGORIES } from "@/commerce/catalog";
import { fail, ok, readActor } from "@/lib/api";

export async function GET() {
  try {
    return ok({ ...await commerceDashboard(await readActor()), packs: BOOST_PACKS, categories: CATEGORIES });
  } catch (error) {
    return fail(error);
  }
}
