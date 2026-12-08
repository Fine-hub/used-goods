"use client";

export function yuan(fen: number): string {
  return `¥${(fen / 100).toFixed(0)}`;
}

export function statusLabel(status: string): string {
  const map: Record<string, string> = {
    pending: "待审核",
    rejected: "已拒绝",
    published: "已发布",
    taken_down: "已下架",
    sold: "已售出",
    requested: "待确认",
    confirmed: "已确认",
    declined: "已拒绝",
    completed: "已成交",
    recycled: "已回收",
    quoted: "已报价",
    accepted: "已接受",
    unassigned: "待派单",
    assigned: "已派单",
    picked_up: "已取货",
    delivered: "已送达",
    open: "待处理",
    resolved: "已处理",
    escalated: "已升级",
  };
  return map[status] ?? status;
}

export function categoryLabel(id?: string): string {
  const map: Record<string, string> = {
    sofa: "沙发椅凳", table: "桌几", bed: "床具", cabinet: "柜架", other: "其他",
  };
  return map[id ?? ""] ?? "";
}

export function qualityLabel(id?: string | null): string {
  return id === "fine" ? "精品" : "一般";
}

export function isFeatured(until?: string | Date | null): boolean {
  return Boolean(until && new Date(until) > new Date());
}

export function fitLine(item: {
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
  floor?: number | null;
  hasElevator?: boolean | null;
}): string {
  const dims = [item.lengthCm, item.widthCm, item.heightCm].filter((n): n is number => Boolean(n));
  const size = dims.length ? `${dims.join("×")}cm` : "";
  const access = item.floor ? `${item.floor}楼${item.hasElevator ? "有电梯" : "无电梯"}` : "";
  return [size, access].filter(Boolean).join(" · ");
}

export function savedPercent(priceFen: number, originalPriceFen?: number | null): number | null {
  if (!originalPriceFen || originalPriceFen <= priceFen) return null;
  return Math.round((1 - priceFen / originalPriceFen) * 100);
}

export function TrustStrip() {
  return (
    <div className="trust">
      <div><strong>物业先审</strong><span>本小区过目再上架</span></div>
      <div><strong>中介清房</strong><span>代业主发帖，成交分 1%</span></div>
      <div><strong>回收托底</strong><span>卖不掉进站，收废品的上门</span></div>
    </div>
  );
}

export function AdSlot({ ads }: { ads: { id: string; title: string; imageUrl: string; clickUrl: string }[] }) {
  if (!ads.length) return null;
  return (
    <div className="grid" style={{ margin: "12px 0" }}>
      {ads.map((ad) => (
        <a key={ad.id} className="ad" href={ad.clickUrl} target="_blank" rel="noreferrer">
          <div className="tag">品牌合作</div>
          {ad.imageUrl ? <img src={ad.imageUrl} alt={ad.title} className="thumb" /> : null}
          <div className="body">{ad.title} →</div>
        </a>
      ))}
    </div>
  );
}
