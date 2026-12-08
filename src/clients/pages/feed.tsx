"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { withPrefix } from "@/clients/paths";
import { AdSlot, TrustStrip, categoryLabel, fitLine, isFeatured, qualityLabel, savedPercent, yuan } from "@/clients/ui/bits";

type City = { id: string; name: string; communities: { id: string; name: string }[] };
type Listing = {
  id: string;
  title: string;
  priceFen: number;
  category?: string;
  quality?: string;
  featuredUntil?: string | null;
  condition?: string;
  negotiable?: boolean;
  originalPriceFen?: number | null;
  lengthCm?: number | null;
  widthCm?: number | null;
  heightCm?: number | null;
  floor?: number | null;
  hasElevator?: boolean | null;
  community: { name: string };
  photos: { url: string }[];
};

const CATS = [
  { id: "", label: "全部" },
  { id: "sofa", label: "沙发椅凳" },
  { id: "table", label: "桌几" },
  { id: "bed", label: "床具" },
  { id: "cabinet", label: "柜架" },
  { id: "other", label: "其他" },
];

export function FeedScreen({ prefix }: { prefix: "/web" | "/m" }) {
  const [cities, setCities] = useState<City[]>([]);
  const [cityId, setCityId] = useState("");
  const [communityId, setCommunityId] = useState("");
  const [category, setCategory] = useState("");
  const [quality, setQuality] = useState("");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [negotiableOnly, setNegotiableOnly] = useState(false);
  const [listings, setListings] = useState<Listing[]>([]);
  const [homeAds, setHomeAds] = useState([]);
  const [listAds, setListAds] = useState([]);

  useEffect(() => {
    fetch("/api/cities").then((r) => r.json()).then((d) => {
      setCities(d.cities ?? []);
      if (d.cities?.[0]) setCityId(d.cities[0].id);
    });
  }, []);

  useEffect(() => {
    if (!cityId) return;
    const params = new URLSearchParams({ cityId });
    if (communityId) params.set("communityId", communityId);
    if (category) params.set("category", category);
    if (quality) params.set("quality", quality);
    if (q.trim()) params.set("q", q.trim());
    if (sort) params.set("sort", sort);
    if (negotiableOnly) params.set("negotiable", "1");
    const cap = Number(maxPrice);
    if (Number.isFinite(cap) && cap > 0) params.set("maxPriceFen", String(Math.round(cap * 100)));
    fetch(`/api/listings?${params}`).then((r) => r.json()).then((d) => setListings(d.listings ?? []));
    fetch(`/api/ads?placement=home_banner&cityId=${cityId}`).then((r) => r.json()).then((d) => setHomeAds(d.ads ?? []));
    fetch(`/api/ads?placement=list_feed&cityId=${cityId}${communityId ? `&communityId=${communityId}` : ""}`)
      .then((r) => r.json())
      .then((d) => setListAds(d.ads ?? []));
  }, [cityId, communityId, category, quality, q, sort, maxPrice, negotiableOnly]);

  const city = cities.find((c) => c.id === cityId);
  const p = (path: string) => withPrefix(prefix, path);
  const featured = listings.filter((i) => isFeatured(i.featuredUntil));

  return (
    <div>
      <section className="hero-shop">
        <h1>小区里的家具，卖得出、买得安心</h1>
        <p>物业审、中介清房、回收站托底。先开一座城，人齐了再复制下一座。</p>
        <div className="row">
          <a className="btn gold" href="#feed">马上逛</a>
          <Link className="btn primary" href={p("/listings/new")}>我要卖 · 免费发帖</Link>
          <Link className="btn ghost" href={p("/network")}>物业 / 中介 / 回收怎么联动</Link>
        </div>
      </section>
      <TrustStrip />
      <AdSlot ads={homeAds} />
      <div className="filters">
        {CATS.map((c) => (
          <button key={c.id} type="button" className={`chip ${category === c.id ? "on" : ""}`} onClick={() => setCategory(c.id)}>
            {c.label}
          </button>
        ))}
        <button type="button" className={`chip ${quality === "fine" ? "on" : ""}`} onClick={() => setQuality(quality === "fine" ? "" : "fine")}>
          只看精品
        </button>
        <button type="button" className={`chip ${negotiableOnly ? "on" : ""}`} onClick={() => setNegotiableOnly((v) => !v)}>
          可小刀
        </button>
      </div>
      <div className="filters">
        <select value={cityId} onChange={(e) => { setCityId(e.target.value); setCommunityId(""); }}>
          {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={communityId} onChange={(e) => setCommunityId(e.target.value)}>
          <option value="">全部小区</option>
          {city?.communities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input className="search-bar" placeholder="搜餐桌、沙发、床…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="">综合</option>
          <option value="price_asc">价格从低到高</option>
          <option value="price_desc">价格从高到低</option>
        </select>
        <input className="search-bar" style={{ maxWidth: 120 }} inputMode="numeric" placeholder="最高价" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
      </div>
      <AdSlot ads={listAds} />
      {featured.length > 0 && (
        <p className="meta">本页 {featured.length} 件置顶好物优先展示 · 卖家可用推广金购买曝光</p>
      )}
      <div id="feed" className="grid grid-3">
        {listings.map((item) => (
          <Link className={`card ${isFeatured(item.featuredUntil) ? "featured" : ""}`} key={item.id} href={p(`/listings/${item.id}`)}>
            {isFeatured(item.featuredUntil) && <span className="hot float">置顶热卖</span>}
            {item.quality === "fine" && <span className="fine float">精品</span>}
            {item.photos[0] ? <img className="thumb" src={item.photos[0].url} alt="" /> : <div className="thumb thumb-ph">暂无实拍</div>}
            <div className="body">
              <h3>{item.title}</h3>
              <div className="price">
                {yuan(item.priceFen)}
                {savedPercent(item.priceFen, item.originalPriceFen) !== null && (
                  <span className="was">{yuan(item.originalPriceFen!)}</span>
                )}
                {item.negotiable !== false && <span className="knife">可小刀</span>}
              </div>
              <div className="meta">{item.community.name} · {categoryLabel(item.category) || item.condition} · {qualityLabel(item.quality)}</div>
              {fitLine(item) && <div className="meta">{fitLine(item)}</div>}
            </div>
          </Link>
        ))}
      </div>
      {listings.length === 0 && (
        <div className="empty">
          <p>这个范围还没有公开家具。</p>
          <Link className="btn primary" href={p("/listings/new")}>成为本小区第一件</Link>
        </div>
      )}
    </div>
  );
}
