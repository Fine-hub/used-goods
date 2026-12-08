import { BOOST_PACKS, CATEGORIES } from "@/commerce/catalog";
import { ok } from "@/lib/api";

export async function GET() {
  return ok({ packs: BOOST_PACKS, categories: CATEGORIES });
}
