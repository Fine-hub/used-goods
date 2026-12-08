import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();
const ROLES = ["buyer", "seller", "courier", "property", "platform_admin", "agent", "recycler", "collector"];

async function main() {
  for (const id of ROLES) {
    await db.role.upsert({ where: { id }, create: { id }, update: {} });
  }
  const passwordHash = await bcrypt.hash("demo12345", 10);
  async function user(email, name, roles) {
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
  await user("admin@local.test", "平台运营", ["platform_admin"]);
  const property = await user("property@local.test", "阳光物业", ["property"]);
  await user("unbound-property@local.test", "未绑定物业", ["property"]);
  const seller = await user("seller@local.test", "卖家小陈", ["seller", "buyer"]);
  await db.user.update({ where: { id: seller.id }, data: { promoBalanceFen: 20000 } });
  await user("buyer@local.test", "买家小周", ["buyer"]);
  await user("courier@local.test", "送货阿强", ["courier"]);
  const agent = await user("agent@local.test", "链家清房", ["agent"]);
  const recycler = await user("recycler@local.test", "城西回收站", ["recycler"]);
  await user("collector@local.test", "老周收废品", ["collector"]);

  const hangzhou = await db.city.upsert({ where: { name: "杭州" }, update: {}, create: { name: "杭州" } });
  const shanghai = await db.city.upsert({ where: { name: "上海" }, update: {}, create: { name: "上海" } });
  const chengdu = await db.city.upsert({ where: { name: "成都" }, update: {}, create: { name: "成都" } });
  const community = await db.community.upsert({
    where: { cityId_name: { cityId: hangzhou.id, name: "阳光花园" } },
    update: {},
    create: { cityId: hangzhou.id, name: "阳光花园" },
  });
  const riverside = await db.community.upsert({
    where: { cityId_name: { cityId: hangzhou.id, name: "临江苑" } },
    update: {},
    create: { cityId: hangzhou.id, name: "临江苑" },
  });
  await db.community.upsert({
    where: { cityId_name: { cityId: hangzhou.id, name: "待入驻苑" } },
    update: {},
    create: { cityId: hangzhou.id, name: "待入驻苑", awaitingProperty: true },
  });
  const pudong = await db.community.upsert({
    where: { cityId_name: { cityId: shanghai.id, name: "陆家花园" } },
    update: {},
    create: { cityId: shanghai.id, name: "陆家花园" },
  });
  const tianfu = await db.community.upsert({
    where: { cityId_name: { cityId: chengdu.id, name: "天府苑" } },
    update: {},
    create: { cityId: chengdu.id, name: "天府苑" },
  });
  await db.propertyCommunity.upsert({
    where: { userId_communityId: { userId: property.id, communityId: community.id } },
    update: {},
    create: { userId: property.id, communityId: community.id },
  });
  await db.agentCommunity.upsert({
    where: { userId_communityId: { userId: agent.id, communityId: community.id } },
    update: {},
    create: { userId: agent.id, communityId: community.id },
  });
  await db.recyclerCity.upsert({
    where: { userId_cityId: { userId: recycler.id, cityId: hangzhou.id } },
    update: {},
    create: { userId: recycler.id, cityId: hangzhou.id },
  });

  async function listing(row) {
    const found = await db.listing.findFirst({ where: { title: row.title } });
    const data = {
      sellerId: seller.id,
      cityId: row.cityId,
      communityId: row.communityId,
      title: row.title,
      category: row.category,
      description: row.description,
      priceFen: row.priceFen,
      condition: row.condition,
      offersDelivery: row.offersDelivery ?? true,
      sellerPhone: row.sellerPhone ?? "13900001111",
      roomNumber: row.roomNumber ?? "3-1202",
      status: row.status ?? "published",
      quality: row.quality ?? "normal",
      recyclable: row.recyclable ?? true,
      lengthCm: row.lengthCm ?? null,
      widthCm: row.widthCm ?? null,
      heightCm: row.heightCm ?? null,
      floor: row.floor ?? null,
      hasElevator: Boolean(row.hasElevator),
      originalPriceFen: row.originalPriceFen ?? null,
      negotiable: row.negotiable !== false,
      agentId: row.agentId ?? null,
      featuredUntil: row.featuredUntil ?? null,
    };
    const photoUrl = row.photoUrl ?? null;
    let saved;
    if (found) {
      saved = await db.listing.update({ where: { id: found.id }, data });
    } else {
      saved = await db.listing.create({ data });
    }
    if (photoUrl) {
      const has = await db.listingPhoto.findFirst({ where: { listingId: saved.id, url: photoUrl } });
      if (!has) {
        await db.listingPhoto.deleteMany({ where: { listingId: saved.id } });
        await db.listingPhoto.create({ data: { listingId: saved.id, url: photoUrl } });
      }
    }
    return saved;
  }

  const boostUntil = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  await listing({
    title: "实木餐桌",
    cityId: hangzhou.id,
    communityId: community.id,
    category: "table",
    description: "一桌四椅，自提或可送货。物业已标精品。",
    priceFen: 48000,
    originalPriceFen: 128000,
    lengthCm: 140,
    widthCm: 80,
    heightCm: 75,
    floor: 3,
    hasElevator: true,
    condition: "八成新",
    quality: "fine",
    photoUrl: "/demo/demo-dining-table.png",
  });
  await listing({
    title: "三人布艺沙发",
    cityId: hangzhou.id,
    communityId: community.id,
    category: "sofa",
    description: "可拆洗套，无烟味。置顶三天。",
    priceFen: 68000,
    originalPriceFen: 129000,
    lengthCm: 220,
    widthCm: 95,
    heightCm: 85,
    floor: 5,
    hasElevator: false,
    condition: "九成新",
    quality: "fine",
    featuredUntil: boostUntil,
    roomNumber: "5-201",
    photoUrl: "/demo/demo-fabric-sofa.png",
  });
  await listing({
    title: "北欧茶几",
    cityId: hangzhou.id,
    communityId: riverside.id,
    category: "table",
    description: "白橡木，轻微使用痕迹。",
    priceFen: 22000,
    condition: "八成新",
    roomNumber: "8-1102",
    photoUrl: "/demo/demo-coffee-table.png",
  });
  await listing({
    title: "儿童书桌",
    cityId: hangzhou.id,
    communityId: riverside.id,
    category: "table",
    description: "带书架，适合小学。",
    priceFen: 18000,
    condition: "七成新",
    roomNumber: "8-603",
    photoUrl: "/demo/demo-kids-desk.png",
  });
  await listing({
    title: "上下铺床架",
    cityId: hangzhou.id,
    communityId: community.id,
    category: "bed",
    description: "铁架稳，含床垫两条。",
    priceFen: 35000,
    condition: "八成新",
    roomNumber: "2-501",
    photoUrl: "/demo/demo-bunk-bed.png",
  });
  await listing({
    title: "三门衣柜",
    cityId: hangzhou.id,
    communityId: community.id,
    category: "cabinet",
    description: "推拉门，内部层板齐全。物业标精品。",
    priceFen: 56000,
    condition: "九成新",
    quality: "fine",
    roomNumber: "6-902",
    photoUrl: "/demo/demo-wardrobe.png",
  });
  await listing({
    title: "真皮单人椅",
    cityId: hangzhou.id,
    communityId: community.id,
    category: "sofa",
    description: "刚拍的图，等物业过目。",
    priceFen: 26000,
    condition: "九成新",
    status: "pending",
    roomNumber: "4-303",
    photoUrl: "/demo/demo-leather-chair.png",
  });
  await listing({
    title: "上海简约餐桌",
    cityId: shanghai.id,
    communityId: pudong.id,
    category: "table",
    description: "陆家花园自提，可送货。",
    priceFen: 39000,
    condition: "八成新",
    roomNumber: "12-1801",
    photoUrl: "/demo/demo-shanghai-table.png",
  });
  await listing({
    title: "成都实木床",
    cityId: chengdu.id,
    communityId: tianfu.id,
    category: "bed",
    description: "1.8 米，含床头。",
    priceFen: 72000,
    originalPriceFen: 98000,
    lengthCm: 208,
    widthCm: 153,
    heightCm: 100,
    floor: 2,
    hasElevator: true,
    condition: "九成新",
    quality: "fine",
    roomNumber: "7-1202",
    photoUrl: "/demo/demo-wood-bed.png",
  });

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
        cityId: hangzhou.id,
        enabled: true,
      },
    });
  }

  const scrap = await listing({
    title: "破旧办公椅",
    cityId: hangzhou.id,
    communityId: community.id,
    category: "sofa",
    description: "中介代清房。卖不掉可走回收站。",
    priceFen: 3000,
    condition: "能坐",
    offersDelivery: false,
    sellerPhone: "13900002222",
    roomNumber: "2-801",
    agentId: agent.id,
    photoUrl: "/demo/demo-office-chair.png",
  });
  const ticket = await db.recycleTicket.findUnique({ where: { listingId: scrap.id } });
  if (!ticket) {
    await db.recycleTicket.create({
      data: {
        listingId: scrap.id,
        requesterId: agent.id,
        communityId: community.id,
        cityId: hangzhou.id,
        status: "requested",
        note: "清房剩的，请报价",
      },
    });
  }

  console.log("Seeded. Demo password: demo12345");
  console.log("admin / property / unbound-property / seller / buyer / courier / agent / recycler / collector @local.test");
}

main().finally(() => db.$disconnect());
