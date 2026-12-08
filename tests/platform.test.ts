import { execSync } from "node:child_process";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createAd, isEligible, serveAds } from "@/advertising/service";
import { listFavorites, toggleFavorite } from "@/commerce/favorites";
import { createReview } from "@/commerce/reviews";
import { boostListing, topUpPromo } from "@/commerce/wallet";
import { createCity, createCommunity } from "@/community/service";
import { actorFromUserId, loginUser, registerUser, setUserRoles, bindPropertyCommunities } from "@/identity/service";
import { createListing, getListingForViewer, moderateListing, publicFeed, setListingQuality, takeDownListing, updateListing } from "@/listing/service";
import { suggestCategory } from "@/listing/suggest";
import { acceptOffer, placeOffer } from "@/order/offers";
import { assignCourier, completeOrder, confirmOrder, createDeliveryJob, placeOrder, updateJobStatus } from "@/order/service";
import { acceptRecycle, assignCollector, listCollectors, quoteRecycle, requestRecycle, updateRecycleStatus } from "@/recycle/service";
import { resetPrisma, getPrisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { resetRateLimits } from "@/security/rate-limit";
import type { Actor } from "@/security/rbac";

const password = "demo12345";

beforeAll(() => {
  execSync("npx prisma db push --skip-generate", {
    env: { ...process.env, DATABASE_URL: "file:./test.db" },
    stdio: "pipe",
  });
});

beforeEach(async () => {
  resetRateLimits();
  const db = getPrisma();
  await db.notification.deleteMany();
  await db.auditLog.deleteMany();
  await db.review.deleteMany();
  await db.favorite.deleteMany();
  await db.ledgerEntry.deleteMany();
  await db.deliveryJob.deleteMany();
  await db.offer.deleteMany();
  await db.order.deleteMany();
  await db.recycleTicket.deleteMany();
  await db.listingPhoto.deleteMany();
  await db.listing.deleteMany();
  await db.complaint.deleteMany();
  await db.ad.deleteMany();
  await db.propertyCommunity.deleteMany();
  await db.agentCommunity.deleteMany();
  await db.recyclerCity.deleteMany();
  await db.session.deleteMany();
  await db.userRole.deleteMany();
  await db.uploadQuota.deleteMany();
  await db.community.deleteMany();
  await db.city.deleteMany();
  await db.user.deleteMany();
});

afterAll(async () => {
  await resetPrisma();
});

async function setupWorld() {
  const adminReg = await registerUser({ email: "admin@t.test", password, name: "Admin" });
  await getPrisma().userRole.create({ data: { userId: adminReg.user.id, roleId: "platform_admin" } });
  const adminActor = await actorFromUserId(adminReg.user.id);
  const city = await createCity(adminActor, "杭州");
  const communityA = await createCommunity(adminActor, { cityId: city.id, name: "阳光花园" });
  const communityB = await createCommunity(adminActor, { cityId: city.id, name: "待入驻苑" });
  const sellerReg = await registerUser({ email: "seller@t.test", password, name: "Seller", roles: ["seller", "buyer"] });
  const buyerReg = await registerUser({ email: "buyer@t.test", password, name: "Buyer", roles: ["buyer"] });
  const courierReg = await registerUser({ email: "courier@t.test", password, name: "Courier", roles: ["buyer"] });
  await setUserRoles(adminActor, courierReg.user.id, ["courier"]);
  const propertyReg = await registerUser({ email: "prop@t.test", password, name: "Prop", roles: ["buyer"] });
  await setUserRoles(adminActor, propertyReg.user.id, ["property"]);
  await bindPropertyCommunities(adminActor, propertyReg.user.id, [communityA.id]);
  const unboundReg = await registerUser({ email: "unbound@t.test", password, name: "Unbound", roles: ["buyer"] });
  await setUserRoles(adminActor, unboundReg.user.id, ["property"]);
  return {
    adminActor,
    city,
    communityA,
    communityB,
    seller: await actorFromUserId(sellerReg.user.id),
    buyer: await actorFromUserId(buyerReg.user.id),
    courier: await actorFromUserId(courierReg.user.id),
    property: await actorFromUserId(propertyReg.user.id),
    unbound: await actorFromUserId(unboundReg.user.id),
    courierId: courierReg.user.id,
  };
}

describe("identity", () => {
  it("registers, logs in, and rejects duplicate email", async () => {
    const first = await registerUser({ email: "a@t.test", password, name: "A" });
    expect(first.token).toBeTruthy();
    const again = await loginUser({ email: "a@t.test", password });
    expect(again.user.id).toBe(first.user.id);
    await expect(registerUser({ email: "a@t.test", password, name: "A" })).rejects.toMatchObject({ code: "email_taken" });
  });
});

describe("marketplace flow", () => {
  it("guest browse, pending-then-publish, order-to-delivery, ads, rbac", async () => {
    const w = await setupWorld();

    await expect(createListing(null, { title: "桌", priceFen: 100, communityId: w.communityA.id })).rejects.toBeInstanceOf(AppError);

    const pending = await createListing(w.seller, {
      title: "实木桌",
      description: "稳",
      priceFen: 19900,
      communityId: w.communityA.id,
      sellerPhone: "13900001111",
      roomNumber: "1-101",
    });
    expect(pending.status).toBe("pending");
    expect((await publicFeed({ cityId: w.city.id })).length).toBe(0);

    await expect(moderateListing(w.courier, pending.id, "approve")).rejects.toMatchObject({ status: 403 });
    await expect(moderateListing(w.unbound, pending.id, "approve")).rejects.toMatchObject({ status: 403 });
    await expect(moderateListing(w.property, (await createListing(w.seller, {
      title: "B小区椅",
      priceFen: 1000,
      communityId: w.communityB.id,
    })).id, "approve")).rejects.toMatchObject({ status: 403 });

    await moderateListing(w.property, pending.id, "approve");
    const feed = await publicFeed({ cityId: w.city.id });
    expect(feed.map((l) => l.title)).toContain("实木桌");

    const guestView = await getListingForViewer(pending.id, null);
    expect(guestView.sellerPhone).toBeNull();
    expect(guestView.roomNumber).toBeNull();

    await expect(placeOrder(null, { listingId: pending.id })).rejects.toBeInstanceOf(AppError);
    const order = await placeOrder(w.buyer, { listingId: pending.id, kind: "buy" });
    expect(order.status).toBe("requested");
    await expect(placeOrder(w.buyer, { listingId: pending.id })).rejects.toMatchObject({ code: "duplicate_order" });

    const buyerView = await getListingForViewer(pending.id, w.buyer);
    expect(buyerView.sellerPhone).toBe("13900001111");

    await confirmOrder(w.seller, order.id);
    await completeOrder(w.seller, order.id);
    const fees = await getPrisma().ledgerEntry.findMany({ where: { orderId: order.id } });
    expect(fees.some((e) => e.kind === "commission_platform" && e.amountFen === 995)).toBe(true);
    expect(fees.some((e) => e.kind === "commission_property" && e.amountFen === 398)).toBe(true);
    expect((await publicFeed({ cityId: w.city.id })).find((l) => l.id === pending.id)).toBeUndefined();

    await expect(createDeliveryJob(w.seller, order.id, { dropoffText: "" })).rejects.toBeInstanceOf(AppError);
    const job = await createDeliveryJob(w.seller, order.id, { dropoffText: "买家门口" });
    const assigned = await assignCourier(w.seller, job.id, w.courierId);
    expect(assigned.status).toBe("assigned");
    await expect(updateJobStatus({ ...w.seller, roles: ["courier"] } as Actor, job.id, "picked_up")).rejects.toBeInstanceOf(AppError);
    await updateJobStatus(w.courier, job.id, "picked_up");
    await updateJobStatus(w.courier, job.id, "delivered");

    const ad = await createAd(w.adminActor, {
      placement: "list_feed",
      title: "搬家季",
      imageUrl: "",
      destUrl: "https://example.com",
      startAt: new Date(Date.now() - 1000),
      endAt: new Date(Date.now() + 86400000),
      cityId: w.city.id,
      enabled: true,
    });
    const served = await serveAds({ placement: "list_feed", cityId: w.city.id });
    expect(served.some((a) => a.id === ad.id)).toBe(true);
    expect(isEligible({ ...ad, enabled: true }, { placement: "list_feed", cityId: w.city.id, now: new Date(ad.endAt.getTime() + 1000) })).toBe(false);
    await expect(createAd(w.seller, {
      placement: "list_feed",
      title: "x",
      imageUrl: "",
      destUrl: "https://example.com",
      startAt: new Date(),
      endAt: new Date(),
    })).rejects.toMatchObject({ status: 403 });

    const audits = await getPrisma().auditLog.findMany({ where: { action: "listing.approve" } });
    expect(audits[0]?.actorId).toBe(w.property.id);
    expect(audits[0]?.targetId).toBe(pending.id);
  });

  it("rejected listing can be edited back to pending and taken down after publish", async () => {
    const w = await setupWorld();
    const listing = await createListing(w.seller, { title: "柜", priceFen: 2000, communityId: w.communityA.id });
    await moderateListing(w.property, listing.id, "reject", "图片不清");
    const edited = await updateListing(w.seller, listing.id, { title: "柜改", priceFen: 2000, communityId: w.communityA.id });
    expect(edited.status).toBe("pending");
    await moderateListing(w.adminActor, listing.id, "approve");
    const down = await takeDownListing(w.seller, listing.id);
    expect(down.status).toBe("taken_down");
    expect(await publicFeed({ cityId: w.city.id })).toHaveLength(0);
  });
});

describe("commerce", () => {
  it("boosts with promo balance and lists featured first", async () => {
    const w = await setupWorld();
    const older = await createListing(w.seller, { title: "旧柜", priceFen: 1000, communityId: w.communityA.id, category: "cabinet" });
    const newer = await createListing(w.seller, { title: "新沙发", priceFen: 3000, communityId: w.communityA.id, category: "sofa" });
    await moderateListing(w.property, older.id, "approve");
    await moderateListing(w.property, newer.id, "approve");
    await expect(boostListing(w.seller, older.id, "d3")).rejects.toMatchObject({ code: "insufficient_promo" });
    await topUpPromo(w.adminActor, w.seller.id, 1900);
    await boostListing(w.seller, older.id, "d3");
    const feed = await publicFeed({ cityId: w.city.id });
    expect(feed[0].id).toBe(older.id);
    const sofas = await publicFeed({ cityId: w.city.id, category: "sofa" });
    expect(sofas.map((l) => l.id)).toEqual([newer.id]);
  });

  it("favorites and buyer review after complete", async () => {
    const w = await setupWorld();
    const listing = await createListing(w.seller, { title: "床", priceFen: 8000, communityId: w.communityA.id });
    await moderateListing(w.property, listing.id, "approve");
    expect((await toggleFavorite(w.buyer, listing.id)).favorited).toBe(true);
    expect((await listFavorites(w.buyer)).length).toBe(1);
    const order = await placeOrder(w.buyer, { listingId: listing.id });
    await confirmOrder(w.seller, order.id);
    await completeOrder(w.seller, order.id);
    const review = await createReview(w.buyer, order.id, { rating: 5, body: "成色如实" });
    expect(review.rating).toBe(5);
    const view = await getListingForViewer(listing.id, w.seller);
    expect(view.reviews[0].body).toBe("成色如实");
  });
});

describe("listing quality", () => {
  it("suggests category from title and keeps quality normal until property marks fine", async () => {
    expect(suggestCategory("实木餐桌")).toBe("table");
    expect(suggestCategory("三门衣柜")).toBe("cabinet");
    expect(suggestCategory("三人布艺沙发")).toBe("sofa");
    expect(suggestCategory("上下铺床架")).toBe("bed");

    const w = await setupWorld();
    const listing = await createListing(w.seller, { title: "实木餐桌", priceFen: 48000, communityId: w.communityA.id });
    expect(listing.category).toBe("table");
    expect(listing.quality).toBe("normal");
    await expect(setListingQuality(w.seller, listing.id, "fine")).rejects.toMatchObject({ status: 403 });
    await moderateListing(w.property, listing.id, "approve", undefined, "fine");
    const published = await getPrisma().listing.findUnique({ where: { id: listing.id } });
    expect(published?.quality).toBe("fine");
    const ordinary = await createListing(w.seller, { title: "旧凳", priceFen: 2000, communityId: w.communityA.id });
    await moderateListing(w.property, ordinary.id, "approve");
    const fineOnly = await publicFeed({ cityId: w.city.id, quality: "fine" });
    expect(fineOnly.map((l) => l.id)).toEqual([listing.id]);
    const all = await publicFeed({ cityId: w.city.id });
    expect(all[0].id).toBe(listing.id);
  });

  it("keeps size and floor, and sorts under a price cap", async () => {
    const w = await setupWorld();
    const sofa = await createListing(w.seller, {
      title: "大沙发",
      priceFen: 50000,
      communityId: w.communityA.id,
      lengthCm: 220,
      widthCm: 95,
      heightCm: 85,
      floor: 5,
      hasElevator: false,
      originalPriceFen: 129000,
    });
    const stool = await createListing(w.seller, { title: "小凳", priceFen: 2000, communityId: w.communityA.id, negotiable: false });
    await moderateListing(w.property, sofa.id, "approve");
    await moderateListing(w.property, stool.id, "approve");
    const cheap = await publicFeed({ cityId: w.city.id, sort: "price_asc", maxPriceFen: 10000 });
    expect(cheap.map((l) => l.id)).toEqual([stool.id]);
    const knife = await publicFeed({ cityId: w.city.id, negotiable: true });
    expect(knife.map((l) => l.id)).toEqual([sofa.id]);
    const viewed = await getListingForViewer(sofa.id, null);
    expect(viewed.lengthCm).toBe(220);
    expect(viewed.floor).toBe(5);
    expect(viewed.hasElevator).toBe(false);
    await moderateListing(w.property, sofa.id, "reject", "补一张侧面");
    const edited = await updateListing(w.seller, sofa.id, { title: "大沙发改", priceFen: 50000, communityId: w.communityA.id });
    expect(edited.lengthCm).toBe(220);
    expect(edited.floor).toBe(5);
  });

  it("turns a lower offer into a confirmed order at the agreed price", async () => {
    const w = await setupWorld();
    const listing = await createListing(w.seller, { title: "可刀餐桌", priceFen: 20000, communityId: w.communityA.id });
    await moderateListing(w.property, listing.id, "approve");
    await expect(placeOffer(w.seller, listing.id, 10000)).rejects.toMatchObject({ status: 400 });
    await expect(placeOffer(w.buyer, listing.id, 20000)).rejects.toMatchObject({ status: 400 });
    const offer = await placeOffer(w.buyer, listing.id, 15000);
    const again = await placeOffer(w.buyer, listing.id, 14000);
    expect(again.id).toBe(offer.id);
    expect(again.amountFen).toBe(14000);
    const fixed = await createListing(w.seller, { title: "一口价柜", priceFen: 8000, communityId: w.communityA.id, negotiable: false });
    await moderateListing(w.property, fixed.id, "approve");
    await expect(placeOffer(w.buyer, fixed.id, 6000)).rejects.toMatchObject({ status: 400 });
    const accepted = await acceptOffer(w.seller, offer.id);
    expect(accepted.order.status).toBe("confirmed");
    expect(accepted.order.agreedPriceFen).toBe(14000);
    await completeOrder(w.buyer, accepted.order.id);
    const fee = await getPrisma().ledgerEntry.findFirst({ where: { orderId: accepted.order.id, kind: "commission_platform" } });
    expect(fee?.amountFen).toBe(700);
  });
});

describe("city ecosystem", () => {
  it("pays agent 1% when a brokered listing sells", async () => {
    const w = await setupWorld();
    const agentReg = await registerUser({ email: "agent@t.test", password, name: "Agent", roles: ["buyer"] });
    await setUserRoles(w.adminActor, agentReg.user.id, ["agent"]);
    const agent = await actorFromUserId(agentReg.user.id);
    const listing = await createListing(agent, {
      title: "中介清房桌",
      priceFen: 19900,
      communityId: w.communityA.id,
    });
    expect(listing.agentId).toBe(agent.id);
    await moderateListing(w.property, listing.id, "approve");
    const order = await placeOrder(w.buyer, { listingId: listing.id });
    await confirmOrder(agent, order.id);
    await completeOrder(agent, order.id);
    const fees = await getPrisma().ledgerEntry.findMany({ where: { orderId: order.id } });
    expect(fees.some((e) => e.kind === "commission_agent" && e.amountFen === 199 && e.userId === agent.id)).toBe(true);
  });

  it("links seller, recycler and collector until the listing is recycled", async () => {
    const w = await setupWorld();
    const recyclerReg = await registerUser({ email: "recycler@t.test", password, name: "Recycler", roles: ["buyer"] });
    await setUserRoles(w.adminActor, recyclerReg.user.id, ["recycler"]);
    await getPrisma().recyclerCity.create({ data: { userId: recyclerReg.user.id, cityId: w.city.id } });
    const recycler = await actorFromUserId(recyclerReg.user.id);
    const collectorReg = await registerUser({ email: "collector@t.test", password, name: "Collector", roles: ["buyer"] });
    await setUserRoles(w.adminActor, collectorReg.user.id, ["collector"]);
    const collector = await actorFromUserId(collectorReg.user.id);

    const listing = await createListing(w.seller, { title: "废沙发", priceFen: 1000, communityId: w.communityA.id });
    await moderateListing(w.property, listing.id, "approve");
    const ticket = await requestRecycle(w.seller, listing.id);
    await quoteRecycle(recycler, ticket.id, 800);
    await acceptRecycle(w.seller, ticket.id);
    expect((await listCollectors()).some((c) => c.id === collector.id)).toBe(true);
    await assignCollector(recycler, ticket.id, collector.id);
    await updateRecycleStatus(collector, ticket.id, "picked_up");
    const done = await updateRecycleStatus(collector, ticket.id, "recycled");
    expect(done.status).toBe("recycled");
    const after = await getPrisma().listing.findUnique({ where: { id: listing.id } });
    expect(after?.status).toBe("recycled");
  });
});

