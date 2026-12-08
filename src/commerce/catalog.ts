export const CATEGORIES = [
  { id: "sofa", label: "沙发椅凳" },
  { id: "table", label: "桌几" },
  { id: "bed", label: "床具" },
  { id: "cabinet", label: "柜架" },
  { id: "other", label: "其他" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export const BOOST_PACKS = {
  d3: { id: "d3", days: 3, priceFen: 1900, label: "置顶 3 天 · ¥19" },
  d7: { id: "d7", days: 7, priceFen: 4900, label: "置顶 7 天 · ¥49" },
} as const;

export type BoostPackId = keyof typeof BOOST_PACKS;

export const PLATFORM_COMMISSION_BPS = 500;
export const PROPERTY_COMMISSION_BPS = 200;
export const AGENT_COMMISSION_BPS = 100;

export function categoryLabel(id: string): string {
  return CATEGORIES.find((c) => c.id === id)?.label ?? "其他";
}

export function isCategory(id: string): id is CategoryId {
  return CATEGORIES.some((c) => c.id === id);
}

export function isBoostPack(id: string): id is BoostPackId {
  return id === "d3" || id === "d7";
}

export function shareFen(amountFen: number, bps: number): number {
  return Math.round((amountFen * bps) / 10000);
}
