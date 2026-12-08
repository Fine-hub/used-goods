import { fail, ok, readActor } from "@/lib/api";
import { listNotifications, markRead, unreadCount } from "@/order/notify";
import { requireUser } from "@/security/rbac";

export async function GET() {
  try {
    const actor = requireUser(await readActor());
    const [items, unread] = await Promise.all([listNotifications(actor.id), unreadCount(actor.id)]);
    return ok({ notifications: items, unread });
  } catch (error) {
    return fail(error);
  }
}

export async function POST() {
  try {
    const actor = requireUser(await readActor());
    await markRead(actor.id);
    return ok({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
