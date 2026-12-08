import type { CategoryId } from "@/commerce/catalog";

const KEYS: { id: CategoryId; words: string[] }[] = [
  { id: "sofa", words: ["沙发床", "沙发", "躺椅", "餐椅", "转椅", "凳", "椅"] },
  { id: "table", words: ["餐桌", "茶几", "书桌", "电脑桌", "梳妆台", "桌", "几"] },
  { id: "bed", words: ["床垫", "上下铺", "床架", "床"] },
  { id: "cabinet", words: ["衣柜", "书柜", "鞋柜", "电视柜", "床头柜", "置物架", "层架", "柜", "架"] },
];

export type QualityId = "normal" | "fine";

export function suggestCategory(title: string, description = ""): CategoryId {
  const text = `${title} ${description}`;
  let best: CategoryId = "other";
  let bestScore = 0;
  for (const row of KEYS) {
    let score = 0;
    for (const word of row.words) {
      if (text.includes(word)) score += word.length;
    }
    if (score > bestScore) {
      bestScore = score;
      best = row.id;
    }
  }
  return best;
}

export function isQuality(value: string): value is QualityId {
  return value === "normal" || value === "fine";
}

export function qualityLabel(value?: string | null): string {
  return value === "fine" ? "精品" : "一般";
}
