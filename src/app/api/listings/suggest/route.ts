import { categoryLabel } from "@/commerce/catalog";
import { ok } from "@/lib/api";
import { qualityLabel, suggestCategory } from "@/listing/suggest";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const title = url.searchParams.get("title") ?? "";
  const description = url.searchParams.get("description") ?? "";
  const category = suggestCategory(title, description);
  return ok({
    category,
    categoryLabel: categoryLabel(category),
    quality: "normal",
    qualityLabel: qualityLabel("normal"),
  });
}
