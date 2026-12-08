import { AppError } from "@/lib/errors";
import { getPrisma } from "@/lib/prisma";

export const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
export const BLOCKED_EXT = new Set(["exe", "svg", "js", "html", "htm"]);

export function maxUploadBytes(): number {
  return Number(process.env.UPLOAD_MAX_BYTES ?? 2 * 1024 * 1024);
}

export function dailyUploadQuota(): number {
  return Number(process.env.UPLOAD_DAILY_QUOTA ?? 20);
}

export function assertImageUpload(input: { filename: string; mime: string; size: number }): void {
  const ext = input.filename.split(".").pop()?.toLowerCase() ?? "";
  if (BLOCKED_EXT.has(ext) || ext === "svg") {
    throw new AppError("不支持的文件类型", 400, "bad_upload_type");
  }
  if (!ALLOWED_IMAGE_TYPES.has(input.mime)) {
    throw new AppError("仅支持 JPEG / PNG / WebP", 400, "bad_upload_type");
  }
  if (input.size > maxUploadBytes()) {
    throw new AppError("图片超过大小限制", 400, "upload_too_large");
  }
}

export async function consumeUploadQuota(userId: string): Promise<void> {
  const day = new Date().toISOString().slice(0, 10);
  const db = getPrisma();
  const row = await db.uploadQuota.findUnique({ where: { userId_day: { userId, day } } });
  if (row && row.count >= dailyUploadQuota()) {
    throw new AppError("今日上传次数已用完", 429, "upload_quota");
  }
  await db.uploadQuota.upsert({
    where: { userId_day: { userId, day } },
    create: { userId, day, count: 1 },
    update: { count: { increment: 1 } },
  });
}
