import { isCategory } from "@/commerce/catalog";
import { AppError } from "@/lib/errors";
import { suggestCategory } from "./suggest";

export type ListingInput = {
  title?: string;
  description?: string;
  priceFen?: number;
  condition?: string;
  communityId?: string;
  offersDelivery?: boolean;
  sellerPhone?: string | null;
  roomNumber?: string | null;
  photoUrls?: string[];
  category?: string;
  recyclable?: boolean;
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
  floor?: number | null;
  hasElevator?: boolean;
  originalPriceFen?: number | null;
  negotiable?: boolean;
};

function optionalInt(value: unknown, label: string, max: number): number | null {
  if (value === undefined || value === null || value === "") return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0 || n > max) {
    throw new AppError(`${label}请填 1 到 ${max} 的整数`, 400, "invalid_listing");
  }
  return n;
}

export function validateListingInput(input: ListingInput): Required<Pick<ListingInput, "title" | "description" | "priceFen" | "condition" | "communityId">> & ListingInput {
  const title = input.title?.trim() ?? "";
  const description = input.description?.trim() ?? "";
  const condition = input.condition?.trim() ?? "good";
  const communityId = input.communityId?.trim() ?? "";
  const priceFen = Number(input.priceFen);
  const category = input.category && isCategory(input.category) ? input.category : suggestCategory(title, description);
  if (!title || !communityId || !Number.isFinite(priceFen) || priceFen <= 0) {
    throw new AppError("标题、价格和小区必填", 400, "invalid_listing");
  }
  const lengthCm = optionalInt(input.lengthCm, "长度（厘米）", 800);
  const widthCm = optionalInt(input.widthCm, "宽度（厘米）", 800);
  const heightCm = optionalInt(input.heightCm, "高度（厘米）", 800);
  const floor = optionalInt(input.floor, "楼层", 80);
  const originalPriceFen = optionalInt(input.originalPriceFen, "入手价（分）", 100_000_000);
  if (originalPriceFen !== null && originalPriceFen <= priceFen) {
    throw new AppError("入手价要高于现价，才会显示省了多少", 400, "invalid_listing");
  }
  return {
    ...input,
    title,
    description,
    condition,
    communityId,
    priceFen,
    category,
    lengthCm,
    widthCm,
    heightCm,
    floor,
    hasElevator: Boolean(input.hasElevator),
    originalPriceFen,
    negotiable: input.negotiable !== false,
  };
}
