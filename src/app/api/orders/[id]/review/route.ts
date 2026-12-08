import { createReview } from "@/commerce/reviews";
import { fail, ok, readActor, readJson } from "@/lib/api";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await readJson<{ rating: number; body?: string }>(request);
    return ok({ review: await createReview(await readActor(), id, body) }, 201);
  } catch (error) {
    return fail(error);
  }
}
