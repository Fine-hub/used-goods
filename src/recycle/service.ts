import { AppError } from "@/lib/errors";
import { getPrisma } from "@/lib/prisma";
import { writeAudit } from "@/security/audit";
import type { Actor } from "@/security/rbac";
import { canModerateCommunity, hasRole, requireRole, requireUser } from "@/security/rbac";
import { notify } from "@/order/notify";

export async function requestRecycle(actor: Actor | null, listingId: string, note?: string) {
  const user = requireUser(actor);
  const listing = await getPrisma().listing.findUnique({ where: { id: listingId }, include: { recycleTicket: true } });
  if (!listing) throw new AppError("帖子不存在", 404, "not_found");
  if (!listing.recyclable) throw new AppError("该件不走回收", 400, "invalid");
  if (listing.recycleTicket) throw new AppError("已在回收链路", 409, "exists");
  const allowed =
    listing.sellerId === user.id ||
    listing.agentId === user.id ||
    canModerateCommunity(user, listing.communityId);
  if (!allowed) throw new AppError("没有权限", 403, "forbidden");
  const ticket = await getPrisma().recycleTicket.create({
    data: {
      listingId,
      requesterId: user.id,
      communityId: listing.communityId,
      cityId: listing.cityId,
      status: "requested",
      note: note?.trim() || null,
    },
  });
  await notify({
    userId: listing.sellerId,
    type: "recycle.requested",
    body: `「${listing.title}」已进入回收站报价`,
    href: "/recycle",
  });
  return ticket;
}

export async function quoteRecycle(actor: Actor | null, ticketId: string, quoteFen: number) {
  const user = requireRole(actor, "recycler");
  if (!Number.isFinite(quoteFen)) throw new AppError("报价无效", 400, "invalid");
  const ticket = await getPrisma().recycleTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw new AppError("回收单不存在", 404, "not_found");
  if (!user.cityIds.includes(ticket.cityId) && !hasRole(user, "platform_admin")) {
    throw new AppError("只收本城货", 403, "forbidden");
  }
  if (!["requested", "quoted"].includes(ticket.status)) throw new AppError("状态不可报价", 400, "invalid");
  const updated = await getPrisma().recycleTicket.update({
    where: { id: ticketId },
    data: { status: "quoted", quoteFen, recyclerId: user.id },
  });
  await notify({
    userId: ticket.requesterId,
    type: "recycle.quoted",
    body: `回收站报价 ¥${Math.round(quoteFen / 100)}`,
    href: "/recycle",
  });
  return updated;
}

export async function acceptRecycle(actor: Actor | null, ticketId: string) {
  const user = requireUser(actor);
  const ticket = await getPrisma().recycleTicket.findUnique({
    where: { id: ticketId },
    include: { listing: true },
  });
  if (!ticket) throw new AppError("回收单不存在", 404, "not_found");
  if (ticket.status !== "quoted") throw new AppError("还没有报价", 400, "invalid");
  const allowed =
    ticket.requesterId === user.id ||
    ticket.listing.sellerId === user.id ||
    ticket.listing.agentId === user.id;
  if (!allowed) throw new AppError("没有权限", 403, "forbidden");
  return getPrisma().recycleTicket.update({ where: { id: ticketId }, data: { status: "accepted" } });
}

export async function assignCollector(actor: Actor | null, ticketId: string, collectorId: string) {
  const user = requireRole(actor, "recycler", "platform_admin");
  const ticket = await getPrisma().recycleTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw new AppError("回收单不存在", 404, "not_found");
  if (ticket.status !== "accepted") throw new AppError("先等卖家接受报价", 400, "invalid");
  if (ticket.recyclerId && ticket.recyclerId !== user.id && !hasRole(user, "platform_admin")) {
    throw new AppError("没有权限", 403, "forbidden");
  }
  const collector = await getPrisma().user.findUnique({ where: { id: collectorId }, include: { roles: true } });
  if (!collector?.roles.some((r) => r.roleId === "collector")) throw new AppError("不是收废品人员", 400, "invalid");
  const updated = await getPrisma().recycleTicket.update({
    where: { id: ticketId },
    data: { collectorId, status: "assigned" },
  });
  await notify({ userId: collectorId, type: "recycle.assigned", body: "有新的上门回收", href: "/recycle" });
  return updated;
}

export async function updateRecycleStatus(actor: Actor | null, ticketId: string, status: "picked_up" | "recycled") {
  const user = requireRole(actor, "collector");
  const ticket = await getPrisma().recycleTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw new AppError("回收单不存在", 404, "not_found");
  if (ticket.collectorId !== user.id) throw new AppError("只能更新自己的单", 403, "forbidden");
  if (status === "picked_up" && ticket.status !== "assigned") throw new AppError("状态不允许", 400, "invalid");
  if (status === "recycled" && ticket.status !== "picked_up") throw new AppError("状态不允许", 400, "invalid");
  const updated = await getPrisma().recycleTicket.update({ where: { id: ticketId }, data: { status } });
  if (status === "recycled") {
    await getPrisma().listing.update({ where: { id: ticket.listingId }, data: { status: "recycled" } });
    await writeAudit({ actorId: user.id, action: "recycle.done", targetType: "recycle_ticket", targetId: ticketId });
  }
  return updated;
}

export async function listRecycleTickets(actor: Actor | null) {
  const user = requireUser(actor);
  const db = getPrisma();
  if (hasRole(user, "platform_admin")) {
    return db.recycleTicket.findMany({
      include: { listing: true, recycler: { select: { name: true } }, collector: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
  }
  if (hasRole(user, "recycler")) {
    if (user.cityIds.length === 0) return [];
    return db.recycleTicket.findMany({
      where: { cityId: { in: user.cityIds } },
      include: { listing: true, recycler: { select: { name: true } }, collector: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
  }
  if (hasRole(user, "collector")) {
    return db.recycleTicket.findMany({
      where: { collectorId: user.id },
      include: { listing: true, recycler: { select: { name: true } }, collector: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
  }
  if (hasRole(user, "property") && user.communityIds.length > 0) {
    return db.recycleTicket.findMany({
      where: { communityId: { in: user.communityIds } },
      include: { listing: true, recycler: { select: { name: true } }, collector: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
  }
  return db.recycleTicket.findMany({
    where: { OR: [{ requesterId: user.id }, { listing: { sellerId: user.id } }, { listing: { agentId: user.id } }] },
    include: { listing: true, recycler: { select: { name: true } }, collector: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function listCollectors() {
  return getPrisma().user.findMany({
    where: { roles: { some: { roleId: "collector" } } },
    select: { id: true, name: true, email: true },
  });
}
