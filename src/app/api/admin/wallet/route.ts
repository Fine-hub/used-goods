import { topUpPromo } from "@/commerce/wallet";
import { fail, ok, readActor, readJson } from "@/lib/api";
import { getPrisma } from "@/lib/prisma";
import { requireRole } from "@/security/rbac";

export async function GET() {
  try {
    const actor = await readActor();
    requireRole(actor, "platform_admin");
    const users = await getPrisma().user.findMany({
      select: { id: true, email: true, name: true, promoBalanceFen: true },
      orderBy: { createdAt: "asc" },
    });
    return ok({ users });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await readJson<{ userId: string; amountFen: number }>(request);
    return ok({ user: await topUpPromo(await readActor(), body.userId, body.amountFen) });
  } catch (error) {
    return fail(error);
  }
}
