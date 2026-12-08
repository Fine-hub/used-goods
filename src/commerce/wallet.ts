import { AppError } from "@/lib/errors";
import { getPrisma } from "@/lib/prisma";
import { writeAudit } from "@/security/audit";
import type { Actor } from "@/security/rbac";
import { requireRole, requireUser } from "@/security/rbac";
import { BOOST_PACKS, isBoostPack } from "./catalog";

export async function topUpPromo(admin: Actor | null, userId: string, amountFen: number) {
  requireRole(admin, "platform_admin");
  if (!Number.isFinite(amountFen) || amountFen <= 0) throw new AppError("充值金额无效", 400, "invalid");
  const db = getPrisma();
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError("用户不存在", 404, "not_found");
  await db.$transaction([
    db.user.update({ where: { id: userId }, data: { promoBalanceFen: { increment: amountFen } } }),
    db.ledgerEntry.create({
      data: { kind: "promo_topup", amountFen, userId, note: "运营充值推广金（线下收款后入账）" },
    }),
  ]);
  await writeAudit({ actorId: admin!.id, action: "wallet.topup", targetType: "user", targetId: userId });
  return db.user.findUniqueOrThrow({ where: { id: userId }, select: { id: true, email: true, promoBalanceFen: true } });
}

export async function boostListing(actor: Actor | null, listingId: string, packId: string) {
  const user = requireUser(actor);
  if (!isBoostPack(packId)) throw new AppError("无效套餐", 400, "invalid");
  const pack = BOOST_PACKS[packId];
  const db = getPrisma();
  const listing = await db.listing.findUnique({ where: { id: listingId } });
  if (!listing) throw new AppError("帖子不存在", 404, "not_found");
  if (listing.sellerId !== user.id) throw new AppError("只能推广自己的帖子", 403, "forbidden");
  if (listing.status !== "published") throw new AppError("仅已发布帖子可置顶", 400, "invalid");
  const seller = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  if (seller.promoBalanceFen < pack.priceFen) throw new AppError("推广金不足，请联系运营充值", 400, "insufficient_promo");
  const base = listing.featuredUntil && listing.featuredUntil > new Date() ? listing.featuredUntil : new Date();
  const featuredUntil = new Date(base.getTime() + pack.days * 24 * 60 * 60 * 1000);
  await db.$transaction([
    db.user.update({ where: { id: user.id }, data: { promoBalanceFen: { decrement: pack.priceFen } } }),
    db.listing.update({ where: { id: listingId }, data: { featuredUntil } }),
    db.ledgerEntry.create({
      data: {
        kind: "promo_spend",
        amountFen: pack.priceFen,
        userId: user.id,
        listingId,
        note: `置顶 ${pack.days} 天`,
      },
    }),
  ]);
  await writeAudit({ actorId: user.id, action: "listing.boost", targetType: "listing", targetId: listingId });
  return db.listing.findUniqueOrThrow({ where: { id: listingId } });
}
