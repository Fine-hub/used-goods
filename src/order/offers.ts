import { AppError } from "@/lib/errors";
import { getPrisma } from "@/lib/prisma";
import type { Actor } from "@/security/rbac";
import { requireRole, requireUser } from "@/security/rbac";
import { notify } from "./notify";

const OPEN = ["requested", "confirmed"];

function yuanLabel(fen: number): string {
  return `${Math.round(fen / 100)} 元`;
}

export async function placeOffer(actor: Actor | null, listingId: string, amountFen: number) {
  const user = requireRole(actor, "buyer");
  const listing = await getPrisma().listing.findUnique({ where: { id: listingId } });
  if (!listing || listing.status !== "published") throw new AppError("帖子不可出价", 400, "invalid");
  if (!listing.negotiable) throw new AppError("卖家标了不议价", 400, "invalid");
  if (listing.sellerId === user.id) throw new AppError("不能给自己出价", 400, "invalid");
  const amount = Math.round(Number(amountFen));
  if (!Number.isInteger(amount) || amount < 100 || amount >= listing.priceFen) {
    throw new AppError("出价要低于标价，且至少 1 元", 400, "invalid");
  }
  const openOrder = await getPrisma().order.findFirst({
    where: { listingId, buyerId: user.id, status: { in: OPEN } },
  });
  if (openOrder) throw new AppError("已有进行中的订单", 409, "duplicate_order");
  const pending = await getPrisma().offer.findFirst({
    where: { listingId, buyerId: user.id, status: "pending" },
  });
  const offer = pending
    ? await getPrisma().offer.update({ where: { id: pending.id }, data: { amountFen: amount } })
    : await getPrisma().offer.create({
        data: { listingId, buyerId: user.id, amountFen: amount, status: "pending" },
      });
  await notify({
    userId: listing.sellerId,
    type: "offer.pending",
    body: `有人出价 ${yuanLabel(amount)}：${listing.title}`,
    href: `/listings/${listingId}`,
  });
  return offer;
}

export async function acceptOffer(actor: Actor | null, offerId: string) {
  const user = requireUser(actor);
  const offer = await getPrisma().offer.findUnique({ where: { id: offerId }, include: { listing: true } });
  if (!offer) throw new AppError("出价不存在", 404, "not_found");
  const isOwner = offer.listing.sellerId === user.id || offer.listing.agentId === user.id;
  if (!isOwner) throw new AppError("没有权限", 403, "forbidden");
  if (offer.status !== "pending") throw new AppError("这口价已经处理过", 400, "invalid");
  if (offer.listing.status !== "published") throw new AppError("帖子已不可售", 400, "invalid");
  const dup = await getPrisma().order.findFirst({
    where: { listingId: offer.listingId, buyerId: offer.buyerId, status: { in: OPEN } },
  });
  if (dup) throw new AppError("买家已有进行中的订单", 409, "duplicate_order");
  const result = await getPrisma().$transaction(async (tx) => {
    const order = await tx.order.create({
      data: {
        listingId: offer.listingId,
        buyerId: offer.buyerId,
        kind: "buy",
        status: "confirmed",
        agreedPriceFen: offer.amountFen,
      },
    });
    const next = await tx.offer.update({
      where: { id: offer.id },
      data: { status: "accepted", orderId: order.id },
    });
    return { offer: next, order };
  });
  await notify({
    userId: offer.buyerId,
    type: "offer.accepted",
    body: `卖家接受了 ${yuanLabel(offer.amountFen)} 的出价：${offer.listing.title}`,
    href: "/orders",
  });
  return result;
}

export async function declineOffer(actor: Actor | null, offerId: string) {
  const user = requireUser(actor);
  const offer = await getPrisma().offer.findUnique({ where: { id: offerId }, include: { listing: true } });
  if (!offer) throw new AppError("出价不存在", 404, "not_found");
  const isOwner = offer.listing.sellerId === user.id || offer.listing.agentId === user.id;
  if (!isOwner) throw new AppError("没有权限", 403, "forbidden");
  if (offer.status !== "pending") throw new AppError("这口价已经处理过", 400, "invalid");
  const next = await getPrisma().offer.update({ where: { id: offerId }, data: { status: "declined" } });
  await notify({
    userId: offer.buyerId,
    type: "offer.declined",
    body: `卖家没接受 ${yuanLabel(offer.amountFen)} 的出价：${offer.listing.title}`,
    href: `/listings/${offer.listingId}`,
  });
  return next;
}

export async function withdrawOffer(actor: Actor | null, offerId: string) {
  const user = requireUser(actor);
  const offer = await getPrisma().offer.findUnique({ where: { id: offerId } });
  if (!offer) throw new AppError("出价不存在", 404, "not_found");
  if (offer.buyerId !== user.id) throw new AppError("没有权限", 403, "forbidden");
  if (offer.status !== "pending") throw new AppError("只能撤回还没处理的出价", 400, "invalid");
  return getPrisma().offer.update({ where: { id: offerId }, data: { status: "withdrawn" } });
}
