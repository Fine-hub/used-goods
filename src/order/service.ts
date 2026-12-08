import { AppError } from "@/lib/errors";
import { getPrisma } from "@/lib/prisma";
import { writeAudit } from "@/security/audit";
import type { Actor } from "@/security/rbac";
import { hasRole, requireRole, requireUser } from "@/security/rbac";
import { recordDealCommission } from "@/commerce/ledger";
import { notify } from "./notify";

const OPEN = ["requested", "confirmed"];

export async function placeOrder(actor: Actor | null, input: { listingId: string; kind?: "view" | "buy" }) {
  const user = requireRole(actor, "buyer");
  const listing = await getPrisma().listing.findUnique({ where: { id: input.listingId } });
  if (!listing || listing.status !== "published") throw new AppError("帖子不可购买", 400, "invalid");
  if (listing.sellerId === user.id) throw new AppError("不能购买自己的家具", 400, "invalid");
  const dup = await getPrisma().order.findFirst({
    where: { listingId: listing.id, buyerId: user.id, status: { in: OPEN } },
  });
  if (dup) throw new AppError("已有进行中的订单", 409, "duplicate_order");
  const order = await getPrisma().order.create({
    data: { listingId: listing.id, buyerId: user.id, kind: input.kind ?? "buy", status: "requested" },
  });
  await notify({
    userId: listing.sellerId,
    type: "order.requested",
    body: `新订单：${listing.title}`,
    href: `/orders`,
  });
  return order;
}

export async function listMyOrders(actor: Actor | null) {
  const user = requireUser(actor);
  return getPrisma().order.findMany({
    where: {
      OR: [{ buyerId: user.id }, { listing: { sellerId: user.id } }, { listing: { agentId: user.id } }],
    },
    include: { listing: { include: { photos: true, community: true } }, buyer: { select: { name: true, email: true } }, review: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function confirmOrder(actor: Actor | null, orderId: string) {
  return setOrderStatus(actor, orderId, "confirmed");
}

export async function declineOrder(actor: Actor | null, orderId: string) {
  return setOrderStatus(actor, orderId, "declined");
}

async function setOrderStatus(actor: Actor | null, orderId: string, status: "confirmed" | "declined") {
  const user = requireUser(actor);
  const order = await getPrisma().order.findUnique({ where: { id: orderId }, include: { listing: true } });
  if (!order) throw new AppError("订单不存在", 404, "not_found");
  const isOwner = order.listing.sellerId === user.id || order.listing.agentId === user.id;
  if (!isOwner) throw new AppError("没有权限", 403, "forbidden");
  if (order.status !== "requested") throw new AppError("订单状态不可变更", 400, "invalid");
  const updated = await getPrisma().order.update({ where: { id: orderId }, data: { status } });
  await notify({
    userId: order.buyerId,
    type: `order.${status}`,
    body: status === "confirmed" ? "卖家已确认订单" : "卖家已拒绝订单",
    href: "/orders",
  });
  return updated;
}

export async function completeOrder(actor: Actor | null, orderId: string) {
  const user = requireUser(actor);
  const order = await getPrisma().order.findUnique({ where: { id: orderId }, include: { listing: true } });
  if (!order) throw new AppError("订单不存在", 404, "not_found");
  const isSeller = order.listing.sellerId === user.id || order.listing.agentId === user.id;
  const isBuyer = order.buyerId === user.id;
  if (!isSeller && !isBuyer) throw new AppError("没有权限", 403, "forbidden");
  if (order.status !== "confirmed") throw new AppError("仅已确认订单可成交", 400, "invalid");
  const updated = await getPrisma().$transaction(async (tx) => {
    const next = await tx.order.update({ where: { id: orderId }, data: { status: "completed" } });
    await tx.listing.update({ where: { id: order.listingId }, data: { status: "sold" } });
    await tx.offer.updateMany({
      where: { listingId: order.listingId, status: "pending" },
      data: { status: "declined" },
    });
    return next;
  });
  await recordDealCommission(orderId, {
    ...order.listing,
    priceFen: order.agreedPriceFen ?? order.listing.priceFen,
  });
  await writeAudit({ actorId: user.id, action: "order.complete", targetType: "order", targetId: orderId });
  return updated;
}

export async function createDeliveryJob(
  actor: Actor | null,
  orderId: string,
  input: { dropoffText: string; feeNote?: string; dropoffCommunityId?: string; courierId?: string },
) {
  const user = requireUser(actor);
  const order = await getPrisma().order.findUnique({ where: { id: orderId }, include: { listing: true, deliveryJob: true } });
  if (!order) throw new AppError("订单不存在", 404, "not_found");
  if (order.status !== "completed") throw new AppError("成交后才能创建送货任务", 400, "invalid");
  if (order.deliveryJob) throw new AppError("送货任务已存在", 409, "exists");
  const canCreate =
    order.listing.sellerId === user.id || (order.listing.offersDelivery && order.buyerId === user.id);
  if (!canCreate) throw new AppError("没有权限", 403, "forbidden");
  if (!input.dropoffText?.trim()) throw new AppError("送货地址必填", 400, "invalid");
  if (input.courierId) {
    const courier = await getPrisma().user.findUnique({
      where: { id: input.courierId },
      include: { roles: true },
    });
    if (!courier?.roles.some((r) => r.roleId === "courier")) throw new AppError("指定用户不是送货员", 400, "invalid");
  }
  const job = await getPrisma().deliveryJob.create({
    data: {
      orderId,
      pickupCommunityId: order.listing.communityId,
      dropoffCommunityId: input.dropoffCommunityId ?? null,
      dropoffText: input.dropoffText.trim(),
      feeNote: input.feeNote ?? null,
      courierId: input.courierId ?? null,
      status: input.courierId ? "assigned" : "unassigned",
    },
  });
  if (input.courierId) {
    await writeAudit({ actorId: user.id, action: "delivery.assign", targetType: "delivery_job", targetId: job.id });
    await notify({ userId: input.courierId, type: "delivery.assigned", body: "你有新的送货任务", href: "/jobs" });
  }
  return job;
}

export async function assignCourier(actor: Actor | null, jobId: string, courierId: string) {
  const user = requireUser(actor);
  const job = await getPrisma().deliveryJob.findUnique({ include: { order: { include: { listing: true } } }, where: { id: jobId } });
  if (!job) throw new AppError("任务不存在", 404, "not_found");
  if (job.order.listing.sellerId !== user.id && !hasRole(user, "platform_admin")) {
    throw new AppError("没有权限", 403, "forbidden");
  }
  const courier = await getPrisma().user.findUnique({ where: { id: courierId }, include: { roles: true } });
  if (!courier?.roles.some((r) => r.roleId === "courier")) throw new AppError("指定用户不是送货员", 400, "invalid");
  const updated = await getPrisma().deliveryJob.update({
    where: { id: jobId },
    data: { courierId, status: "assigned" },
  });
  await writeAudit({ actorId: user.id, action: "delivery.assign", targetType: "delivery_job", targetId: jobId });
  await notify({ userId: courierId, type: "delivery.assigned", body: "你有新的送货任务", href: "/jobs" });
  return updated;
}

export async function updateJobStatus(actor: Actor | null, jobId: string, status: "picked_up" | "delivered") {
  const user = requireRole(actor, "courier");
  const job = await getPrisma().deliveryJob.findUnique({ where: { id: jobId } });
  if (!job) throw new AppError("任务不存在", 404, "not_found");
  if (job.courierId !== user.id) throw new AppError("只能更新指派给自己的任务", 403, "forbidden");
  if (status === "picked_up" && job.status !== "assigned") throw new AppError("状态不允许", 400, "invalid");
  if (status === "delivered" && job.status !== "picked_up") throw new AppError("状态不允许", 400, "invalid");
  return getPrisma().deliveryJob.update({ where: { id: jobId }, data: { status } });
}

export async function listDeliveryJobs(actor: Actor | null) {
  const user = requireUser(actor);
  if (hasRole(user, "platform_admin")) {
    return getPrisma().deliveryJob.findMany({
      include: { order: { include: { listing: true } }, courier: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
  }
  if (hasRole(user, "property")) {
    if (user.communityIds.length === 0) return [];
    return getPrisma().deliveryJob.findMany({
      where: {
        OR: [
          { pickupCommunityId: { in: user.communityIds } },
          { dropoffCommunityId: { in: user.communityIds } },
        ],
      },
      include: { order: { include: { listing: true } }, courier: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
  }
  if (hasRole(user, "courier")) {
    return getPrisma().deliveryJob.findMany({
      where: { courierId: user.id },
      include: { order: { include: { listing: true } }, courier: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
  }
  return getPrisma().deliveryJob.findMany({
    where: { order: { OR: [{ buyerId: user.id }, { listing: { sellerId: user.id } }] } },
    include: { order: { include: { listing: true } }, courier: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function listCouriers() {
  const rows = await getPrisma().user.findMany({
    where: { roles: { some: { roleId: "courier" } } },
    select: { id: true, name: true, email: true },
  });
  return rows;
}
