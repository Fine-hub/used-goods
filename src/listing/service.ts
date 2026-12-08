import { AppError } from "@/lib/errors";
import { getPrisma } from "@/lib/prisma";
import { writeAudit } from "@/security/audit";
import type { Actor } from "@/security/rbac";
import { canModerateCommunity, hasRole, requireRole, requireUser } from "@/security/rbac";
import { notify } from "@/order/notify";
import { isQuality, type QualityId } from "./suggest";
import { validateListingInput, type ListingInput } from "./validate";
import { canSeeContact, publicizeListing } from "./visibility";

const OPEN_ORDER = ["requested", "confirmed"];

export async function createListing(actor: Actor | null, input: ListingInput) {
  const user = requireRole(actor, "seller", "agent");
  const data = validateListingInput(input);
  const community = await getPrisma().community.findUnique({ where: { id: data.communityId } });
  if (!community) throw new AppError("小区不存在", 400, "invalid_listing");
  const asAgent = hasRole(user, "agent");
  const listing = await getPrisma().listing.create({
    data: {
      sellerId: user.id,
      agentId: asAgent ? user.id : null,
      recyclable: data.recyclable !== false,
      cityId: community.cityId,
      communityId: community.id,
      title: data.title,
      description: data.description,
      priceFen: data.priceFen,
      condition: data.condition,
      offersDelivery: Boolean(data.offersDelivery),
      sellerPhone: data.sellerPhone ?? null,
      roomNumber: data.roomNumber ?? null,
      category: data.category ?? "other",
      quality: "normal",
      lengthCm: data.lengthCm ?? null,
      widthCm: data.widthCm ?? null,
      heightCm: data.heightCm ?? null,
      floor: data.floor ?? null,
      hasElevator: Boolean(data.hasElevator),
      originalPriceFen: data.originalPriceFen ?? null,
      negotiable: data.negotiable !== false,
      status: "pending",
      photos: { create: (data.photoUrls ?? []).map((url) => ({ url })) },
    },
    include: { photos: true, community: true, city: true },
  });
  return listing;
}

export async function updateListing(actor: Actor | null, listingId: string, input: ListingInput) {
  const user = requireRole(actor, "seller", "agent");
  const existing = await getPrisma().listing.findUnique({ where: { id: listingId } });
  if (!existing) throw new AppError("帖子不存在", 404, "not_found");
  if (existing.sellerId !== user.id && existing.agentId !== user.id) throw new AppError("只能编辑自己的帖子", 403, "forbidden");
  if (!["pending", "rejected"].includes(existing.status)) {
    throw new AppError("仅待审或已拒绝的帖子可编辑", 400, "invalid");
  }
  const data = validateListingInput({ ...existing, ...input, priceFen: input.priceFen ?? existing.priceFen });
  const community = await getPrisma().community.findUnique({ where: { id: data.communityId } });
  if (!community) throw new AppError("小区不存在", 400, "invalid_listing");
  return getPrisma().listing.update({
    where: { id: listingId },
    data: {
      title: data.title,
      description: data.description,
      priceFen: data.priceFen,
      condition: data.condition,
      communityId: community.id,
      cityId: community.cityId,
      offersDelivery: Boolean(data.offersDelivery),
      sellerPhone: data.sellerPhone ?? existing.sellerPhone,
      roomNumber: data.roomNumber ?? existing.roomNumber,
      category: data.category ?? existing.category,
      recyclable: data.recyclable ?? existing.recyclable,
      lengthCm: data.lengthCm ?? null,
      widthCm: data.widthCm ?? null,
      heightCm: data.heightCm ?? null,
      floor: data.floor ?? null,
      hasElevator: Boolean(data.hasElevator),
      originalPriceFen: data.originalPriceFen ?? null,
      negotiable: data.negotiable !== false,
      quality: "normal",
      status: "pending",
      rejectReason: null,
      photos: data.photoUrls
        ? { deleteMany: {}, create: data.photoUrls.map((url) => ({ url })) }
        : undefined,
    },
    include: { photos: true, community: true, city: true },
  });
}

export async function takeDownListing(actor: Actor | null, listingId: string) {
  const user = requireUser(actor);
  const existing = await getPrisma().listing.findUnique({ where: { id: listingId } });
  if (!existing) throw new AppError("帖子不存在", 404, "not_found");
  const owner = existing.sellerId === user.id;
  const moderator = canModerateCommunity(user, existing.communityId);
  if (!owner && !moderator) throw new AppError("没有权限", 403, "forbidden");
  return getPrisma().listing.update({ where: { id: listingId }, data: { status: "taken_down" } });
}

export async function moderateListing(
  actor: Actor | null,
  listingId: string,
  action: "approve" | "reject",
  reason?: string,
  quality?: QualityId,
) {
  const user = requireUser(actor);
  const existing = await getPrisma().listing.findUnique({ where: { id: listingId } });
  if (!existing) throw new AppError("帖子不存在", 404, "not_found");
  if (!canModerateCommunity(user, existing.communityId)) {
    throw new AppError("无权审核该小区", 403, "forbidden");
  }
  if (action === "reject" && !reason?.trim()) throw new AppError("拒绝原因必填", 400, "invalid");
  const nextQuality = quality && isQuality(quality) ? quality : existing.quality;
  const updated = await getPrisma().listing.update({
    where: { id: listingId },
    data:
      action === "approve"
        ? { status: "published", rejectReason: null, quality: nextQuality }
        : { status: "rejected", rejectReason: reason!.trim() },
  });
  await writeAudit({
    actorId: user.id,
    action: action === "approve" ? "listing.approve" : "listing.reject",
    targetType: "listing",
    targetId: listingId,
  });
  await notify({
    userId: existing.sellerId,
    type: "listing.moderated",
    body: action === "approve" ? `「${existing.title}」已通过审核` : `「${existing.title}」未通过：${reason}`,
    href: `/listings/${listingId}`,
  });
  return updated;
}

export async function setListingQuality(actor: Actor | null, listingId: string, quality: QualityId) {
  const user = requireUser(actor);
  if (!isQuality(quality)) throw new AppError("品质无效", 400, "invalid");
  const existing = await getPrisma().listing.findUnique({ where: { id: listingId } });
  if (!existing) throw new AppError("帖子不存在", 404, "not_found");
  if (!canModerateCommunity(user, existing.communityId)) {
    throw new AppError("无权认定该小区品质", 403, "forbidden");
  }
  if (!["published", "pending"].includes(existing.status)) {
    throw new AppError("当前状态不能改品质", 400, "invalid");
  }
  const updated = await getPrisma().listing.update({ where: { id: listingId }, data: { quality } });
  await writeAudit({ actorId: user.id, action: "listing.quality", targetType: "listing", targetId: listingId });
  return updated;
}

export async function publicFeed(filters: {
  cityId?: string;
  communityId?: string;
  category?: string;
  q?: string;
  quality?: string;
  sort?: string;
  maxPriceFen?: number;
  negotiable?: boolean;
}) {
  const q = filters.q?.trim();
  const maxPrice = Number(filters.maxPriceFen);
  const rows = await getPrisma().listing.findMany({
    where: {
      status: "published",
      cityId: filters.cityId || undefined,
      communityId: filters.communityId || undefined,
      category: filters.category || undefined,
      quality: filters.quality && isQuality(filters.quality) ? filters.quality : undefined,
      title: q ? { contains: q } : undefined,
      negotiable: filters.negotiable ? true : undefined,
      priceFen: Number.isFinite(maxPrice) && maxPrice > 0 ? { lte: maxPrice } : undefined,
    },
    include: { photos: true, community: true, city: true },
  });
  const now = Date.now();
  const byPrice = filters.sort === "price_asc" || filters.sort === "price_desc";
  return rows.sort((a, b) => {
    if (byPrice) {
      const diff = filters.sort === "price_asc" ? a.priceFen - b.priceFen : b.priceFen - a.priceFen;
      if (diff !== 0) return diff;
      return b.createdAt.getTime() - a.createdAt.getTime();
    }
    const af = a.featuredUntil && a.featuredUntil.getTime() > now ? 1 : 0;
    const bf = b.featuredUntil && b.featuredUntil.getTime() > now ? 1 : 0;
    if (af !== bf) return bf - af;
    const aq = a.quality === "fine" ? 1 : 0;
    const bq = b.quality === "fine" ? 1 : 0;
    if (aq !== bq) return bq - aq;
    return b.createdAt.getTime() - a.createdAt.getTime();
  });
}

export async function myListings(actor: Actor | null) {
  const user = requireRole(actor, "seller", "agent");
  return getPrisma().listing.findMany({
    where: { OR: [{ sellerId: user.id }, { agentId: user.id }] },
    orderBy: { createdAt: "desc" },
    include: { photos: true, community: true, city: true },
  });
}

export async function moderationQueue(actor: Actor | null) {
  const user = requireUser(actor);
  if (!hasRole(user, "property") && !hasRole(user, "platform_admin")) {
    throw new AppError("没有权限", 403, "forbidden");
  }
  if (hasRole(user, "platform_admin")) {
    return getPrisma().listing.findMany({
      where: { status: "pending" },
      include: { photos: true, community: true, city: true, seller: { select: { name: true, email: true } } },
      orderBy: { createdAt: "asc" },
    });
  }
  if (user.communityIds.length === 0) return [];
  return getPrisma().listing.findMany({
    where: { status: "pending", communityId: { in: user.communityIds } },
    include: { photos: true, community: true, city: true, seller: { select: { name: true, email: true } } },
    orderBy: { createdAt: "asc" },
  });
}

export async function getListingForViewer(listingId: string, actor: Actor | null) {
  const listing = await getPrisma().listing.findUnique({
    where: { id: listingId },
    include: { photos: true, community: true, city: true, seller: { select: { id: true, name: true } }, recycleTicket: true },
  });
  if (!listing) throw new AppError("帖子不存在", 404, "not_found");
  const isOwner = actor?.id === listing.sellerId || actor?.id === listing.agentId;
  if (listing.status !== "published" && !isOwner && !(actor && canModerateCommunity(actor, listing.communityId))) {
    throw new AppError("帖子不存在", 404, "not_found");
  }
  let hasBuyerOrder = false;
  if (actor && hasRole(actor, "buyer")) {
    const order = await getPrisma().order.findFirst({
      where: { listingId, buyerId: actor.id, status: { in: OPEN_ORDER } },
    });
    hasBuyerOrder = Boolean(order);
  }
  const visible = canSeeContact(actor, { sellerId: listing.sellerId, hasBuyerOrder });
  const reviews = await getPrisma().review.findMany({
    where: { order: { listingId } },
    include: { author: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
  let favorited = false;
  if (actor) {
    favorited = Boolean(
      await getPrisma().favorite.findUnique({
        where: { userId_listingId: { userId: actor.id, listingId } },
      }),
    );
  }
  const featured = Boolean(listing.featuredUntil && listing.featuredUntil > new Date());
  const pendingOffers = await getPrisma().offer.findMany({
    where: { listingId, status: "pending" },
    include: { buyer: { select: { id: true, name: true } } },
    orderBy: { amountFen: "desc" },
  });
  const myOffer = actor ? pendingOffers.find((offer) => offer.buyerId === actor.id) ?? null : null;
  const offers = isOwner ? pendingOffers : [];
  return { ...publicizeListing(listing, visible), reviews, favorited, featured, offers, myOffer };
}
