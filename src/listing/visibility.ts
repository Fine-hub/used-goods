import type { Actor } from "@/security/rbac";
import { hasRole } from "@/security/rbac";

export function canSeeContact(actor: Actor | null, input: { sellerId: string; hasBuyerOrder: boolean }): boolean {
  if (!actor) return false;
  if (actor.id === input.sellerId) return true;
  if (hasRole(actor, "platform_admin") || hasRole(actor, "property")) return true;
  return input.hasBuyerOrder;
}

export function publicizeListing<T extends { sellerPhone?: string | null; roomNumber?: string | null }>(
  listing: T,
  visible: boolean,
): T {
  if (visible) return listing;
  return { ...listing, sellerPhone: null, roomNumber: null };
}
