import { AppError } from "@/lib/errors";
import { getPrisma } from "@/lib/prisma";
import type { Actor } from "@/security/rbac";
import { requireUser } from "@/security/rbac";

export async function createReview(actor: Actor | null, orderId: string, input: { rating: number; body?: string }) {
  const user = requireUser(actor);
  const rating = Number(input.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new AppError("评分须为 1-5", 400, "invalid");
  const order = await getPrisma().order.findUnique({ where: { id: orderId }, include: { review: true, listing: true } });
  if (!order) throw new AppError("订单不存在", 404, "not_found");
  if (order.status !== "completed") throw new AppError("成交后才能评价", 400, "invalid");
  if (order.buyerId !== user.id) throw new AppError("仅买家可评价", 403, "forbidden");
  if (order.review) throw new AppError("已经评价过", 409, "exists");
  return getPrisma().review.create({
    data: { orderId, authorId: user.id, rating, body: input.body?.trim() ?? "" },
  });
}

export async function reviewsForListing(listingId: string) {
  return getPrisma().review.findMany({
    where: { order: { listingId } },
    include: { author: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
}
