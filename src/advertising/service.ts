import { AppError } from "@/lib/errors";
import { getPrisma } from "@/lib/prisma";
import { writeAudit } from "@/security/audit";
import type { Actor } from "@/security/rbac";
import { requireRole } from "@/security/rbac";

export const PLACEMENTS = ["home_banner", "list_feed", "detail_sidebar"] as const;
export type Placement = (typeof PLACEMENTS)[number];

export type AdInput = {
  placement: string;
  title: string;
  imageUrl: string;
  destUrl: string;
  startAt: string | Date;
  endAt: string | Date;
  cityId?: string | null;
  communityId?: string | null;
  enabled?: boolean;
};

export async function createAd(actor: Actor | null, input: AdInput) {
  const admin = requireRole(actor, "platform_admin");
  if (!PLACEMENTS.includes(input.placement as Placement)) throw new AppError("无效广告位", 400, "invalid");
  if (!input.title?.trim() || !input.destUrl?.trim()) throw new AppError("标题和跳转地址必填", 400, "invalid");
  const ad = await getPrisma().ad.create({
    data: {
      placement: input.placement,
      title: input.title.trim(),
      imageUrl: input.imageUrl || "",
      destUrl: input.destUrl.trim(),
      startAt: new Date(input.startAt),
      endAt: new Date(input.endAt),
      cityId: input.cityId || null,
      communityId: input.communityId || null,
      enabled: input.enabled ?? true,
    },
  });
  await writeAudit({ actorId: admin.id, action: "ad.enable", targetType: "ad", targetId: ad.id });
  return ad;
}

export async function updateAd(actor: Actor | null, id: string, input: Partial<AdInput>) {
  const admin = requireRole(actor, "platform_admin");
  const existing = await getPrisma().ad.findUnique({ where: { id } });
  if (!existing) throw new AppError("广告不存在", 404, "not_found");
  const enabled = input.enabled ?? existing.enabled;
  const ad = await getPrisma().ad.update({
    where: { id },
    data: {
      title: input.title?.trim() ?? existing.title,
      imageUrl: input.imageUrl ?? existing.imageUrl,
      destUrl: input.destUrl?.trim() ?? existing.destUrl,
      startAt: input.startAt ? new Date(input.startAt) : existing.startAt,
      endAt: input.endAt ? new Date(input.endAt) : existing.endAt,
      cityId: input.cityId === undefined ? existing.cityId : input.cityId,
      communityId: input.communityId === undefined ? existing.communityId : input.communityId,
      enabled,
      placement: input.placement ?? existing.placement,
    },
  });
  if (enabled !== existing.enabled) {
    await writeAudit({
      actorId: admin.id,
      action: enabled ? "ad.enable" : "ad.disable",
      targetType: "ad",
      targetId: id,
    });
  }
  return ad;
}

export async function listAds(actor: Actor | null) {
  requireRole(actor, "platform_admin");
  return getPrisma().ad.findMany({ orderBy: { startAt: "desc" } });
}

export function isEligible(
  ad: { enabled: boolean; startAt: Date; endAt: Date; cityId: string | null; communityId: string | null; placement: string },
  query: { placement: string; cityId?: string; communityId?: string; now?: Date },
): boolean {
  const now = query.now ?? new Date();
  if (!ad.enabled) return false;
  if (ad.placement !== query.placement) return false;
  if (now < ad.startAt || now > ad.endAt) return false;
  if (ad.cityId && query.cityId && ad.cityId !== query.cityId) return false;
  if (ad.communityId && query.communityId && ad.communityId !== query.communityId) return false;
  return true;
}

export async function serveAds(query: { placement: string; cityId?: string; communityId?: string }) {
  const ads = await getPrisma().ad.findMany();
  const eligible = ads.filter((ad) => isEligible(ad, query));
  if (eligible.length === 0) return [];
  await getPrisma().ad.updateMany({
    where: { id: { in: eligible.map((a) => a.id) } },
    data: { impressions: { increment: 1 } },
  });
  return eligible.map((ad) => ({
    id: ad.id,
    placement: ad.placement,
    title: ad.title,
    imageUrl: ad.imageUrl,
    clickUrl: `/api/ads/${ad.id}/click`,
  }));
}

export async function clickAd(id: string): Promise<string> {
  const ad = await getPrisma().ad.findUnique({ where: { id } });
  if (!ad) throw new AppError("广告不存在", 404, "not_found");
  await getPrisma().ad.update({ where: { id }, data: { clicks: { increment: 1 } } });
  return ad.destUrl;
}
