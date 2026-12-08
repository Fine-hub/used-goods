import { AppError } from "@/lib/errors";
import { getPrisma } from "@/lib/prisma";
import type { Actor } from "@/security/rbac";
import { canModerateCommunity, hasRole, requireRole, requireUser } from "@/security/rbac";

export async function createComplaint(
  actor: Actor | null,
  input: { communityId: string; body: string; listingId?: string; orderId?: string },
) {
  const user = requireUser(actor);
  if (!input.body?.trim() || !input.communityId) throw new AppError("投诉内容和小区必填", 400, "invalid");
  return getPrisma().complaint.create({
    data: {
      authorId: user.id,
      communityId: input.communityId,
      listingId: input.listingId ?? null,
      orderId: input.orderId ?? null,
      body: input.body.trim(),
      status: "open",
    },
  });
}

export async function listComplaints(actor: Actor | null) {
  const user = requireUser(actor);
  if (hasRole(user, "platform_admin")) {
    return getPrisma().complaint.findMany({
      include: { author: { select: { name: true } }, community: true, listing: true },
      orderBy: { createdAt: "desc" },
    });
  }
  requireRole(user, "property");
  if (user.communityIds.length === 0) return [];
  return getPrisma().complaint.findMany({
    where: { communityId: { in: user.communityIds } },
    include: { author: { select: { name: true } }, community: true, listing: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function resolveComplaint(actor: Actor | null, id: string) {
  const user = requireUser(actor);
  const row = await getPrisma().complaint.findUnique({ where: { id } });
  if (!row) throw new AppError("投诉不存在", 404, "not_found");
  if (!canModerateCommunity(user, row.communityId)) throw new AppError("没有权限", 403, "forbidden");
  return getPrisma().complaint.update({ where: { id }, data: { status: "resolved" } });
}

export async function escalateComplaint(actor: Actor | null, id: string) {
  const user = requireRole(actor, "property");
  const row = await getPrisma().complaint.findUnique({ where: { id } });
  if (!row) throw new AppError("投诉不存在", 404, "not_found");
  if (!user.communityIds.includes(row.communityId)) throw new AppError("没有权限", 403, "forbidden");
  return getPrisma().complaint.update({ where: { id }, data: { status: "escalated" } });
}
