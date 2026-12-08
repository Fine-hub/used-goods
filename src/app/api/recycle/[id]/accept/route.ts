import { fail, ok, readActor } from "@/lib/api";
import { acceptRecycle } from "@/recycle/service";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    return ok({ ticket: await acceptRecycle(await readActor(), id) });
  } catch (error) {
    return fail(error);
  }
}
