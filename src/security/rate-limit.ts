import { AppError } from "@/lib/errors";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

const WINDOWS: Record<string, { limit: number; ms: number }> = {
  register: { limit: 5, ms: 15 * 60 * 1000 },
  login: { limit: 10, ms: 15 * 60 * 1000 },
  "listing.create": { limit: 20, ms: 60 * 60 * 1000 },
  "order.create": { limit: 30, ms: 60 * 60 * 1000 },
  "offer.create": { limit: 30, ms: 60 * 60 * 1000 },
};

export function resetRateLimits(): void {
  buckets.clear();
}

export function assertRateLimit(action: keyof typeof WINDOWS, parts: { ip?: string; userId?: string }): void {
  const cfg = WINDOWS[action];
  const keys = [`${action}:ip:${parts.ip ?? "unknown"}`];
  if (parts.userId) keys.push(`${action}:user:${parts.userId}`);
  const now = Date.now();
  for (const key of keys) {
    const current = buckets.get(key);
    if (!current || current.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + cfg.ms });
      continue;
    }
    if (current.count >= cfg.limit) {
      throw new AppError("请求过于频繁，请稍后再试", 429, "rate_limited");
    }
    current.count += 1;
  }
}
