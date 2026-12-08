import { AppError } from "@/lib/errors";
import type { RoleId } from "@/identity/roles";

export type Actor = {
  id: string;
  roles: RoleId[];
  communityIds: string[];
  cityIds: string[];
};

export function hasRole(actor: Actor | null | undefined, role: RoleId): boolean {
  return Boolean(actor?.roles.includes(role));
}

export function requireUser(actor: Actor | null | undefined): Actor {
  if (!actor) throw new AppError("请先登录", 401, "unauthenticated");
  return actor;
}

export function requireRole(actor: Actor | null | undefined, ...roles: RoleId[]): Actor {
  const user = requireUser(actor);
  if (!roles.some((role) => user.roles.includes(role))) {
    throw new AppError("没有权限", 403, "forbidden");
  }
  return user;
}

export function canModerateCommunity(actor: Actor, communityId: string): boolean {
  if (hasRole(actor, "platform_admin")) return true;
  return hasRole(actor, "property") && actor.communityIds.includes(communityId);
}

export function requireCommunityScope(actor: Actor, communityId: string): void {
  if (!canModerateCommunity(actor, communityId)) {
    throw new AppError("无权审核该小区", 403, "forbidden");
  }
}

export function propertyScope(actor: Actor): string[] {
  if (hasRole(actor, "platform_admin")) return ["*"];
  if (!hasRole(actor, "property")) return [];
  return actor.communityIds;
}
