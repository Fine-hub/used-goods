export const ROLES = [
  "buyer",
  "seller",
  "courier",
  "property",
  "platform_admin",
  "agent",
  "recycler",
  "collector",
] as const;
export type RoleId = (typeof ROLES)[number];

export const SELF_SERVE_ROLES: RoleId[] = ["buyer", "seller"];

export function isRole(value: string): value is RoleId {
  return (ROLES as readonly string[]).includes(value);
}
