import { getPrisma } from "@/lib/prisma";

export async function notify(input: { userId: string; type: string; body: string; href?: string }) {
  return getPrisma().notification.create({ data: input });
}

export async function listNotifications(userId: string) {
  return getPrisma().notification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50 });
}

export async function unreadCount(userId: string) {
  return getPrisma().notification.count({ where: { userId, read: false } });
}

export async function markRead(userId: string, id?: string) {
  if (id) {
    await getPrisma().notification.updateMany({ where: { id, userId }, data: { read: true } });
    return;
  }
  await getPrisma().notification.updateMany({ where: { userId }, data: { read: true } });
}
