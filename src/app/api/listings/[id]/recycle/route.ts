import { fail, ok, readActor, readJson } from "@/lib/api";
import { requestRecycle } from "@/recycle/service";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await readJson<{ note?: string }>(request).catch(() => ({ note: undefined }));
    return ok({ ticket: await requestRecycle(await readActor(), id, body.note) }, 201);
  } catch (error) {
    return fail(error);
  }
}
