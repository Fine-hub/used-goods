import { AppError } from "@/lib/errors";
import { getPrisma } from "@/lib/prisma";
import type { Actor } from "@/security/rbac";
import { requireUser } from "@/security/rbac";

export async function toggleFavorite(actor: Actor | null, listingId: string) {
  const user = requireUser(actor);
  const db = getPrisma();
  const listing = await db.listing.findUnique({ where: { id: listingId } });
  if (!listing) throw new AppError("帖子不存在", 404, "not_found");
  const existing = await db.favorite.findUnique({ where: { userId_listingId: { userId: user.id, listingId } } });
  if (existing) {
    await db.favorite.delete({ where: { userId_listingId: { userId: user.id, listingId } } });
    return { favorited: false };
  }
  await db.favorite.create({ data: { userId: user.id, listingId } });
  return { favorited: true };
}

export async function listFavorites(actor: Actor | null) {
  const user = requireUser(actor);
  return getPrisma().favorite.findMany({
    where: { userId: user.id },
    include: { listing: { include: { photos: true, community: true } } },
    orderBy: { createdAt: "desc" },
  });
}
