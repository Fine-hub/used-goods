import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
const users = await db.user.findMany({ select: { email: true, name: true } });
console.log(process.env.DATABASE_URL, users);
await db.$disconnect();
