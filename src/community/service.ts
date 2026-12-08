import { AppError } from "@/lib/errors";
import { getPrisma } from "@/lib/prisma";
import type { Actor } from "@/security/rbac";
import { requireRole } from "@/security/rbac";

export async function listCities() {
  return getPrisma().city.findMany({ orderBy: { name: "asc" }, include: { communities: { orderBy: { name: "asc" } } } });
}

export async function createCity(actor: Actor | null, name: string) {
  requireRole(actor, "platform_admin");
  const trimmed = name.trim();
  if (!trimmed) throw new AppError("城市名必填", 400, "invalid");
  return getPrisma().city.create({ data: { name: trimmed } });
}

export async function createCommunity(actor: Actor | null, input: { cityId: string; name: string; awaitingProperty?: boolean }) {
  requireRole(actor, "platform_admin");
  const name = input.name.trim();
  if (!name || !input.cityId) throw new AppError("城市和小区名必填", 400, "invalid");
  const city = await getPrisma().city.findUnique({ where: { id: input.cityId } });
  if (!city) throw new AppError("城市不存在", 400, "invalid");
  return getPrisma().community.create({
    data: { cityId: input.cityId, name, awaitingProperty: Boolean(input.awaitingProperty) },
  });
}
