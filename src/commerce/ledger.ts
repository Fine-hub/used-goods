import { getPrisma } from "@/lib/prisma";
import type { Actor } from "@/security/rbac";
import { hasRole, requireUser } from "@/security/rbac";
import { AGENT_COMMISSION_BPS, PROPERTY_COMMISSION_BPS, PLATFORM_COMMISSION_BPS, shareFen } from "./catalog";

export async function recordDealCommission(
  orderId: string,
  listing: { id: string; priceFen: number; communityId: string; agentId?: string | null },
) {
  const db = getPrisma();
  const exists = await db.ledgerEntry.findFirst({ where: { orderId, kind: "commission_platform" } });
  if (exists) return;
  const platformFen = shareFen(listing.priceFen, PLATFORM_COMMISSION_BPS);
  const propertyFen = shareFen(listing.priceFen, PROPERTY_COMMISSION_BPS);
  const rows = [
    {
      kind: "commission_platform",
      amountFen: platformFen,
      orderId,
      listingId: listing.id,
      communityId: listing.communityId,
      note: "成交平台服务费 5%",
    },
    {
      kind: "commission_property",
      amountFen: propertyFen,
      orderId,
      listingId: listing.id,
      communityId: listing.communityId,
      note: "小区物业渠道费 2%",
    },
  ];
  if (listing.agentId) {
    rows.push({
      kind: "commission_agent",
      amountFen: shareFen(listing.priceFen, AGENT_COMMISSION_BPS),
      orderId,
      listingId: listing.id,
      communityId: listing.communityId,
      userId: listing.agentId,
      note: "中介带看/代发分成 1%",
    } as any);
  }
  await db.ledgerEntry.createMany({ data: rows });
}

export async function commerceDashboard(actor: Actor | null) {
  const user = requireUser(actor);
  const db = getPrisma();
  if (!hasRole(user, "platform_admin") && !hasRole(user, "property")) {
    const mine = await db.ledgerEntry.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    const spent = mine.filter((e) => e.kind === "promo_spend").reduce((s, e) => s + e.amountFen, 0);
    return { scope: "seller", promoSpentFen: spent, entries: mine, gmvFen: 0, platformFen: 0, propertyFen: 0, deals: 0, promoFen: spent };
  }
  if (!hasRole(user, "platform_admin") && user.communityIds.length === 0) {
    return { scope: "property", gmvFen: 0, platformFen: 0, propertyFen: 0, deals: 0, promoFen: 0, entries: [] };
  }
  const communityIds = hasRole(user, "platform_admin") ? undefined : user.communityIds;
  const entries = await db.ledgerEntry.findMany({
    where: communityIds
      ? { communityId: { in: communityIds }, kind: { in: ["commission_platform", "commission_property"] } }
      : { kind: { in: ["commission_platform", "commission_property", "commission_agent", "promo_spend"] } },
    orderBy: { createdAt: "desc" },
    take: 80,
  });
  const deals = await db.order.findMany({
    where: {
      status: "completed",
      listing: communityIds ? { communityId: { in: communityIds } } : undefined,
    },
    include: { listing: true },
  });
  const gmvFen = deals.reduce((s, o) => s + (o.agreedPriceFen ?? o.listing.priceFen), 0);
  return {
    scope: hasRole(user, "platform_admin") ? "platform" : "property",
    deals: deals.length,
    gmvFen,
    platformFen: entries.filter((e) => e.kind === "commission_platform").reduce((s, e) => s + e.amountFen, 0),
    propertyFen: entries.filter((e) => e.kind === "commission_property").reduce((s, e) => s + e.amountFen, 0),
    agentFen: entries.filter((e) => e.kind === "commission_agent").reduce((s, e) => s + e.amountFen, 0),
    promoFen: entries.filter((e) => e.kind === "promo_spend").reduce((s, e) => s + e.amountFen, 0),
    entries,
  };
}
