import { randomBytes } from "node:crypto";
import { AppError } from "@/lib/errors";
import { getPrisma } from "@/lib/prisma";
import { writeAudit } from "@/security/audit";
import type { Actor } from "@/security/rbac";
import { requireRole } from "@/security/rbac";
import { isRole, ROLES, SELF_SERVE_ROLES, type RoleId } from "./roles";
import { hashPassword, verifyPassword } from "./passwords";

const SESSION_DAYS = 14;

export type PublicUser = {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  roles: RoleId[];
  communityIds: string[];
  promoBalanceFen: number;
};

export async function ensureRoleRows(): Promise<void> {
  const db = getPrisma();
  for (const id of ROLES) {
    await db.role.upsert({ where: { id }, create: { id }, update: {} });
  }
}

export async function actorFromUserId(userId: string): Promise<Actor> {
  const db = getPrisma();
  const user = await db.user.findUnique({
    where: { id: userId },
    include: { roles: true, propertyCommunities: true, agentCommunities: true, recyclerCities: true },
  });
  if (!user) throw new AppError("用户不存在", 401, "unauthenticated");
  const communityIds = [
    ...user.propertyCommunities.map((p) => p.communityId),
    ...user.agentCommunities.map((p) => p.communityId),
  ];
  return {
    id: user.id,
    roles: user.roles.map((r) => r.roleId).filter(isRole),
    communityIds: [...new Set(communityIds)],
    cityIds: user.recyclerCities.map((r) => r.cityId),
  };
}

export async function toPublicUser(userId: string): Promise<PublicUser> {
  const db = getPrisma();
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    include: { roles: true, propertyCommunities: true },
  });
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    roles: user.roles.map((r) => r.roleId).filter(isRole),
    communityIds: user.propertyCommunities.map((p) => p.communityId),
    promoBalanceFen: user.promoBalanceFen,
  };
}

export async function registerUser(input: {
  email: string;
  password: string;
  name: string;
  phone?: string;
  roles?: RoleId[];
}): Promise<{ user: PublicUser; token: string }> {
  await ensureRoleRows();
  const email = input.email.trim().toLowerCase();
  if (!email || !input.password || input.password.length < 8 || !input.name.trim()) {
    throw new AppError("邮箱、姓名和至少 8 位密码必填", 400, "invalid");
  }
  const db = getPrisma();
  const exists = await db.user.findUnique({ where: { email } });
  if (exists) throw new AppError("该邮箱已注册", 409, "email_taken");
  const roles = (input.roles ?? ["buyer", "seller"]).filter((r) => SELF_SERVE_ROLES.includes(r));
  if (roles.length === 0) roles.push("buyer", "seller");
  const user = await db.user.create({
    data: {
      email,
      name: input.name.trim(),
      phone: input.phone?.trim() || null,
      passwordHash: await hashPassword(input.password),
      roles: { create: roles.map((roleId) => ({ roleId })) },
    },
  });
  const token = await createSession(user.id);
  return { user: await toPublicUser(user.id), token };
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<{ user: PublicUser; token: string }> {
  const db = getPrisma();
  const user = await db.user.findUnique({ where: { email: input.email.trim().toLowerCase() } });
  if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
    await writeAudit({ actorId: user?.id ?? null, action: "auth.login_failed", targetType: "user", targetId: input.email });
    throw new AppError("邮箱或密码错误", 401, "bad_credentials");
  }
  const token = await createSession(user.id);
  return { user: await toPublicUser(user.id), token };
}

export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await getPrisma().session.create({ data: { token, userId, expiresAt } });
  return token;
}

export async function userIdFromToken(token: string | undefined | null): Promise<string | null> {
  if (!token) return null;
  const session = await getPrisma().session.findUnique({ where: { token } });
  if (!session || session.expiresAt < new Date()) return null;
  return session.userId;
}

export async function actorFromToken(token: string | undefined | null): Promise<Actor | null> {
  const userId = await userIdFromToken(token);
  if (!userId) return null;
  return actorFromUserId(userId);
}

export async function logoutToken(token: string | undefined | null): Promise<void> {
  if (!token) return;
  await getPrisma().session.deleteMany({ where: { token } });
}

export async function setUserRoles(admin: Actor | null, userId: string, roles: RoleId[]): Promise<PublicUser> {
  const actor = requireRole(admin, "platform_admin");
  const unique = [...new Set(roles.filter(isRole))];
  const db = getPrisma();
  await db.userRole.deleteMany({ where: { userId } });
  await db.userRole.createMany({ data: unique.map((roleId) => ({ userId, roleId })) });
  await writeAudit({ actorId: actor.id, action: "role.change", targetType: "user", targetId: userId });
  return toPublicUser(userId);
}

export async function bindPropertyCommunities(admin: Actor | null, userId: string, communityIds: string[]): Promise<PublicUser> {
  const actor = requireRole(admin, "platform_admin");
  const db = getPrisma();
  await db.propertyCommunity.deleteMany({ where: { userId } });
  await db.propertyCommunity.createMany({
    data: communityIds.map((communityId) => ({ userId, communityId })),
  });
  await writeAudit({ actorId: actor.id, action: "role.change", targetType: "property_scope", targetId: userId });
  return toPublicUser(userId);
}

export async function bindAgentCommunities(admin: Actor | null, userId: string, communityIds: string[]): Promise<PublicUser> {
  const actor = requireRole(admin, "platform_admin");
  const db = getPrisma();
  await db.agentCommunity.deleteMany({ where: { userId } });
  await db.agentCommunity.createMany({
    data: communityIds.map((communityId) => ({ userId, communityId })),
  });
  await writeAudit({ actorId: actor.id, action: "role.change", targetType: "agent_scope", targetId: userId });
  return toPublicUser(userId);
}

export async function bindRecyclerCities(admin: Actor | null, userId: string, cityIds: string[]): Promise<PublicUser> {
  const actor = requireRole(admin, "platform_admin");
  const db = getPrisma();
  await db.recyclerCity.deleteMany({ where: { userId } });
  await db.recyclerCity.createMany({
    data: cityIds.map((cityId) => ({ userId, cityId })),
  });
  await writeAudit({ actorId: actor.id, action: "role.change", targetType: "recycler_scope", targetId: userId });
  return toPublicUser(userId);
}
