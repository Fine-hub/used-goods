import { setUserRoles } from "@/identity/service";
import { fail, ok, readActor, readJson } from "@/lib/api";
import type { RoleId } from "@/identity/roles";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await readJson<{ roles: RoleId[] }>(request);
    return ok({ user: await setUserRoles(await readActor(), id, body.roles) });
  } catch (error) {
    return fail(error);
  }
}
