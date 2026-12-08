import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/identity/passwords";
import { ROLES } from "../src/identity/roles";

const db = new PrismaClient();

async function main() {
  for (const id of ROLES) {
    await db.role.upsert({ where: { id }, create: { id }, update: {} });
  }
  const passwordHash = await hashPassword("demo12345");
  async function user(email: string, name: string, roles: string[]) {
    return db.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        name,
        passwordHash,
        phone: "13800000000",
        roles: { create: roles.map((roleId) => ({ roleId })) },
      },
    });
  }
  const admin = await user("admin@local.test", "平台运营", ["platform_admin"]);
  const property = await user("property@local.test", "阳光物业", ["property"]);
  await user("unbound-property@local.test", "未绑定物业", ["property"]);
  const seller = await user("seller@local.test", "卖家小陈", ["seller", "buyer"]);
  const buyer = await user("buyer@local.test", "买家小周", ["buyer"]);
  await user("courier@local.test", "送货阿强", ["courier"]);

  const city = await db.city.upsert({ where: { name: "杭州" }, update: {}, create: { name: "杭州" } });
  const community = await db.community.upsert({
    where: { cityId_name: { cityId: city.id, name: "阳光花园" } },
    update: {},
    create: { cityId: city.id, name: "阳光花园" },
  });
  await db.community.upsert({
    where: { cityId_name: { cityId: city.id, name: "待入驻苑" } },
    update: {},
    create: { cityId: city.id, name: "待入驻苑", awaitingProperty: true },
  });
  await db.propertyCommunity.upsert({
    where: { userId_communityId: { userId: property.id, communityId: community.id } },
    update: {},
    create: { userId: property.id, communityId: community.id },
  });

  const existing = await db.listing.findFirst({ where: { title: "实木餐桌" } });
  if (!existing) {
    await db.listing.create({
      data: {
        sellerId: seller.id,
        cityId: city.id,
        communityId: community.id,
        title: "实木餐桌",
        description: "一桌四椅，自提或可送货。",
        priceFen: 48000,
        condition: "八成新",
        offersDelivery: true,
        sellerPhone: "13900001111",
        roomNumber: "3-1202",
        status: "published",
      },
    });
  }

  const ad = await db.ad.findFirst({ where: { title: "春季搬家季" } });
  if (!ad) {
    const now = new Date();
    await db.ad.create({
      data: {
        placement: "list_feed",
        title: "春季搬家季",
        imageUrl: "",
        destUrl: "https://example.com",
        startAt: now,
        endAt: new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000),
        cityId: city.id,
        enabled: true,
      },
    });
  }

  console.log("Seeded. Demo password: demo12345");
  console.log("admin / property / unbound-property / seller / buyer / courier @local.test");
  void admin;
  void buyer;
}

main().finally(() => db.$disconnect());
