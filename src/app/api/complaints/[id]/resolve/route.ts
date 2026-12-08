import { resolveComplaint } from "@/community/complaints";
import { fail, ok, readActor } from "@/lib/api";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    return ok({ complaint: await resolveComplaint(await readActor(), id) });
  } catch (error) {
    return fail(error);
  }
}
