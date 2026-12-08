"use client";

import { useEffect, useState } from "react";
import { withPrefix } from "@/clients/paths";
import { AdSlot, categoryLabel, fitLine, qualityLabel, savedPercent, statusLabel, yuan } from "@/clients/ui/bits";
import { useMe } from "@/clients/ui/chrome";

export function ListingDetailScreen({ prefix, id }: { prefix: "/web" | "/m"; id: string }) {
  const { user } = useMe();
  const [item, setItem] = useState<any>(null);
  const [ads, setAds] = useState([]);
  const [error, setError] = useState("");
  const [kind, setKind] = useState<"buy" | "view">("buy");
  const [offerYuan, setOfferYuan] = useState("");
  const [boosting, setBoosting] = useState(false);

  async function load() {
    const res = await fetch(`/api/listings/${id}`);
    const data = await res.json();
    if (!res.ok) setError(data.error);
    else setItem(data.listing);
  }

  useEffect(() => { load(); }, [id]);

  useEffect(() => {
    if (!item) return;
    fetch(`/api/ads?placement=detail_sidebar&cityId=${item.cityId}&communityId=${item.communityId}`)
      .then((r) => r.json())
      .then((d) => setAds(d.ads ?? []));
  }, [item]);

  async function order() {
    if (!user) {
      window.location.href = withPrefix(prefix, "/login");
      return;
    }
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingId: id, kind }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error);
    else window.location.href = withPrefix(prefix, "/orders");
  }

  async function offer() {
    if (!user) {
      window.location.href = withPrefix(prefix, "/login");
      return;
    }
    const res = await fetch(`/api/listings/${id}/offers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amountFen: Math.round(Number(offerYuan) * 100) }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error);
    else {
      setError("");
      load();
    }
  }

  async function offerAct(offerId: string, action: "accept" | "decline" | "withdraw") {
    const res = await fetch(`/api/offers/${offerId}/${action}`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) setError(data.error);
    else if (action === "accept") window.location.href = withPrefix(prefix, "/orders");
    else load();
  }

  async function favorite() {
    if (!user) {
      window.location.href = withPrefix(prefix, "/login");
      return;
    }
    const res = await fetch("/api/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingId: id }),
    });
    const data = await res.json();
    setItem({ ...item, favorited: data.favorited });
  }

  async function boost(pack: "d3" | "d7") {
    setBoosting(true);
    const res = await fetch(`/api/listings/${id}/boost`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pack }),
    });
    const data = await res.json();
    setBoosting(false);
    if (!res.ok) setError(data.error);
    else load();
  }

  if (!item) return <p className="meta">{error || "加载中…"}</p>;
  const canBuy = item.status === "published" && user?.id !== item.sellerId;
  const isSeller = user?.id === item.sellerId;
  const canAnswerOffers = isSeller || item.agentId === user?.id;
  const fit = fitLine(item);
  const saved = savedPercent(item.priceFen, item.originalPriceFen);

  return (
    <div className={prefix === "/web" ? "row" : ""} style={{ alignItems: "flex-start" }}>
      <article className="panel" style={{ flex: 2, minWidth: 0 }}>
        {item.photos?.[0]
          ? <img src={item.photos[0].url} alt="" className="thumb" style={{ height: prefix === "/web" ? 360 : 240, borderRadius: 12 }} />
          : <div className="thumb thumb-ph" style={{ height: 200, borderRadius: 12 }}>卖家未传实拍</div>}
        <h1 style={{ marginBottom: 6 }}>{item.featured && <span className="hot">置顶热卖</span>}{item.quality === "fine" && <span className="fine">精品</span>}{item.title}</h1>
        <p className="meta">{item.city?.name} · {item.community?.name} · {categoryLabel(item.category)} · {qualityLabel(item.quality)} · {item.condition} · {statusLabel(item.status)}</p>
        <p>{item.description}</p>
        {(fit || saved !== null) && (
          <div className="specs">
            {fit && <span>{fit}</span>}
            {saved !== null && <span>入手 {yuan(item.originalPriceFen)} · 省 {saved}%</span>}
            {item.negotiable !== false && <span>可小刀</span>}
          </div>
        )}
        {item.floor && !item.hasElevator && <p className="meta">无电梯。上门前先说好搬运，大件建议两个人。</p>}
        {item.offersDelivery && <p className="ok">含送货选项，成交后可派单</p>}
        {item.rejectReason && <p className="err">未过审：{item.rejectReason}</p>}

        {item.reviews?.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <h3>买过的人怎么说</h3>
            {item.reviews.map((r: any) => (
              <p key={r.id} className="meta">{"★".repeat(r.rating)} {r.author?.name} · {r.body || "好评"}</p>
            ))}
          </div>
        )}
      </article>

      <aside style={{ flex: 1, minWidth: 260 }}>
        <div className="buybox">
          <div className="price">
            {yuan(item.priceFen)}
            {saved !== null && <span className="was">{yuan(item.originalPriceFen)}</span>}
          </div>
          <p className="meta">线下面交。议价成交按成交价记账：平台 5%、物业 2%，不经平台收款。</p>
          {item.sellerPhone && <p>电话 {item.sellerPhone}{item.roomNumber ? ` · ${item.roomNumber}` : ""}</p>}
          {!item.sellerPhone && <p className="meta">{user ? "下单后显示卖家电话和房号" : "登录并预约后可见联系方式"}</p>}
          {error && <p className="err">{error}</p>}
          {canBuy && (
            <>
              <label>
                你想怎么看
                <select value={kind} onChange={(e) => setKind(e.target.value as "buy" | "view")}>
                  <option value="buy">我要买，先锁意向</option>
                  <option value="view">先预约看货</option>
                </select>
              </label>
              {item.negotiable !== false && (
                <div className="row">
                  <input
                    type="number"
                    min={1}
                    placeholder={item.myOffer ? `当前出价 ${yuan(item.myOffer.amountFen)}，可改` : "出个价（元）"}
                    value={offerYuan}
                    onChange={(e) => setOfferYuan(e.target.value)}
                  />
                  <button className="gold" type="button" onClick={offer} disabled={!offerYuan}>出价</button>
                  {item.myOffer && (
                    <button className="ghost" type="button" onClick={() => offerAct(item.myOffer.id, "withdraw")}>撤回</button>
                  )}
                </div>
              )}
              <div className="sticky-cta">
                <button className="ghost" type="button" onClick={favorite}>{item.favorited ? "已收藏" : "收藏"}</button>
                <button className="primary wide" type="button" onClick={order}>{user ? "按标价预约" : "登录后下单"}</button>
              </div>
            </>
          )}
          {canAnswerOffers && item.offers?.length > 0 && (
            <div>
              <p className="meta">买家出价，接受后按这个价确认订单。</p>
              {item.offers.map((row: { id: string; amountFen: number; buyer?: { name?: string } }) => (
                <div className="row" key={row.id} style={{ marginBottom: 8 }}>
                  <strong>{yuan(row.amountFen)}</strong>
                  <span className="meta">{row.buyer?.name}</span>
                  <button className="primary" type="button" onClick={() => offerAct(row.id, "accept")}>接受</button>
                  <button className="danger" type="button" onClick={() => offerAct(row.id, "decline")}>拒绝</button>
                </div>
              ))}
            </div>
          )}
          {!user && item.status === "published" && (
            <div className="sticky-cta">
              <a className="btn ghost" href={withPrefix(prefix, "/login")}>登录收藏</a>
              <a className="btn primary wide" href={withPrefix(prefix, "/login")}>登录后联系卖家</a>
            </div>
          )}
          {user && (user.roles.includes("property") || user.roles.includes("platform_admin")) && item.status === "published" && (
            <button className="gold wide" type="button" onClick={async () => {
              const next = item.quality === "fine" ? "normal" : "fine";
              const res = await fetch(`/api/listings/${id}/quality`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ quality: next }),
              });
              const data = await res.json();
              if (!res.ok) setError(data.error);
              else load();
            }}>{item.quality === "fine" ? "取消精品，改回一般" : "物业认定：标为精品"}</button>
          )}
          {isSeller && item.status === "published" && (
            <div>
              <p className="meta">曝光不够？用推广金插到列表最前。</p>
              <div className="row">
                <button className="pack" type="button" disabled={boosting} onClick={() => boost("d3")}>
                  <strong>3 天置顶</strong>
                  <span className="price" style={{ fontSize: 18 }}>¥19</span>
                  <span className="meta">适合急售</span>
                </button>
                <button className="pack" type="button" disabled={boosting} onClick={() => boost("d7")}>
                  <strong>7 天置顶</strong>
                  <span className="price" style={{ fontSize: 18 }}>¥49</span>
                  <span className="meta">周末看货高峰</span>
                </button>
              </div>
              <p className="meta">余额 {yuan(user?.promoBalanceFen ?? 0)} · 不够去「生意」找运营充</p>
              <button className="ghost" type="button" onClick={() => fetch(`/api/listings/${id}/takedown`, { method: "POST" }).then(load)}>下架</button>
            </div>
          )}
          {(isSeller || item.agentId === user?.id || user?.roles.includes("property")) && item.recyclable && !item.recycleTicket && ["published", "taken_down", "rejected"].includes(item.status) && (
            <button className="gold wide" type="button" onClick={async () => {
              const res = await fetch(`/api/listings/${id}/recycle`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
              const data = await res.json();
              if (!res.ok) setError(data.error);
              else window.location.href = withPrefix(prefix, "/recycle");
            }}>卖不掉？交给回收站</button>
          )}
          {isSeller && ["pending", "rejected"].includes(item.status) && (
            <a className="btn primary wide" href={withPrefix(prefix, `/listings/${id}/edit`)}>改完再送审</a>
          )}
          {user && <p><button className="ghost" type="button" onClick={async () => {
            const body = window.prompt("投诉说明");
            if (!body) return;
            await fetch("/api/complaints", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ communityId: item.communityId, listingId: id, body }),
            });
            alert("已交给本小区物业");
          }}>货物有问题？投诉物业</button></p>}
        </div>
        <AdSlot ads={ads} />
      </aside>
    </div>
  );
}
