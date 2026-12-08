"use client";

import { useEffect, useState } from "react";
import { withPrefix } from "@/clients/paths";

type City = { id: string; name: string; communities: { id: string; name: string }[] };

export function ListingFormScreen({
  prefix,
  listingId,
}: {
  prefix: "/web" | "/m";
  listingId?: string;
}) {
  const [cities, setCities] = useState<City[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [lengthCm, setLengthCm] = useState("");
  const [widthCm, setWidthCm] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [floor, setFloor] = useState("");
  const [hasElevator, setHasElevator] = useState(true);
  const [negotiable, setNegotiable] = useState(true);
  const [condition, setCondition] = useState("八成新");
  const [communityId, setCommunityId] = useState("");
  const [category, setCategory] = useState("other");
  const [categoryHint, setCategoryHint] = useState("");
  const [categoryTouched, setCategoryTouched] = useState(false);
  const [offersDelivery, setOffersDelivery] = useState(true);
  const [recyclable, setRecyclable] = useState(true);
  const [sellerPhone, setSellerPhone] = useState("");
  const [roomNumber, setRoomNumber] = useState("");
  const [photoUrls, setPhotoUrls] = useState<string[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/cities").then((r) => r.json()).then((d) => {
      setCities(d.cities ?? []);
      if (!communityId && d.cities?.[0]?.communities?.[0]) setCommunityId(d.cities[0].communities[0].id);
    });
    if (listingId) {
      fetch(`/api/listings/${listingId}`).then((r) => r.json()).then((d) => {
        const item = d.listing;
        if (!item) return;
        setTitle(item.title);
        setDescription(item.description);
        setPrice(String(item.priceFen / 100));
        setOriginalPrice(item.originalPriceFen ? String(item.originalPriceFen / 100) : "");
        setLengthCm(item.lengthCm ? String(item.lengthCm) : "");
        setWidthCm(item.widthCm ? String(item.widthCm) : "");
        setHeightCm(item.heightCm ? String(item.heightCm) : "");
        setFloor(item.floor ? String(item.floor) : "");
        setHasElevator(Boolean(item.hasElevator));
        setNegotiable(item.negotiable !== false);
        setCondition(item.condition);
        setCommunityId(item.communityId);
        setCategory(item.category ?? "other");
        setCategoryTouched(true);
        setOffersDelivery(item.offersDelivery);
        setRecyclable(item.recyclable !== false);
        setSellerPhone(item.sellerPhone ?? "");
        setRoomNumber(item.roomNumber ?? "");
        setPhotoUrls(item.photos?.map((p: { url: string }) => p.url) ?? []);
      });
    }
  }, [listingId]);

  useEffect(() => {
    if (categoryTouched || !title.trim()) return;
    const t = setTimeout(() => {
      fetch(`/api/listings/suggest?title=${encodeURIComponent(title)}&description=${encodeURIComponent(description)}`)
        .then((r) => r.json())
        .then((d) => {
          if (d.category) {
            setCategory(d.category);
            setCategoryHint(d.category === "other" ? "没看出来品类，请自己选" : `已根据标题建议：${d.categoryLabel}，可改`);
          }
        });
    }, 280);
    return () => clearTimeout(t);
  }, [title, description, categoryTouched]);

  async function upload(file: File) {
    const form = new FormData();
    form.set("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: form });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "上传失败");
    setPhotoUrls((cur) => [...cur, data.url]);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const payload = {
      title,
      description,
      priceFen: Math.round(Number(price) * 100),
      originalPriceFen: originalPrice.trim() ? Math.round(Number(originalPrice) * 100) : null,
      lengthCm: lengthCm.trim() ? Math.round(Number(lengthCm)) : null,
      widthCm: widthCm.trim() ? Math.round(Number(widthCm)) : null,
      heightCm: heightCm.trim() ? Math.round(Number(heightCm)) : null,
      floor: floor.trim() ? Math.round(Number(floor)) : null,
      hasElevator,
      negotiable,
      condition,
      communityId,
      category,
      offersDelivery,
      recyclable,
      sellerPhone,
      roomNumber,
      photoUrls,
    };
    const res = await fetch(listingId ? `/api/listings/${listingId}` : "/api/listings", {
      method: listingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "提交失败");
      return;
    }
    window.location.href = withPrefix(prefix, `/listings/${data.listing.id}`);
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h2>{listingId ? "改完再送审" : "免费上架，邻居先看见"}</h2>
      <p className="meta">写清成色、尺寸和楼层。买家进门前最常问这三样。品类按标题建议。精品要物业认定，卖家勾不了。</p>
      <label>标题<input value={title} onChange={(e) => setTitle(e.target.value)} required /></label>
      <label>描述<textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} /></label>
      <div className="row">
        <label>现价（元）<input type="number" min={1} value={price} onChange={(e) => setPrice(e.target.value)} required /></label>
        <label>入手价（元，选填）<input type="number" min={1} value={originalPrice} onChange={(e) => setOriginalPrice(e.target.value)} placeholder="高于现价才显示省了多少" /></label>
      </div>
      <div className="row">
        <label>长 cm<input type="number" min={1} value={lengthCm} onChange={(e) => setLengthCm(e.target.value)} /></label>
        <label>宽 cm<input type="number" min={1} value={widthCm} onChange={(e) => setWidthCm(e.target.value)} /></label>
        <label>高 cm<input type="number" min={1} value={heightCm} onChange={(e) => setHeightCm(e.target.value)} /></label>
      </div>
      <label>楼层<input type="number" min={1} max={80} value={floor} onChange={(e) => setFloor(e.target.value)} placeholder="自提时买家要先看楼层" /></label>
      <label><input type="checkbox" checked={hasElevator} onChange={(e) => setHasElevator(e.target.checked)} /> 有电梯</label>
      <label><input type="checkbox" checked={negotiable} onChange={(e) => setNegotiable(e.target.checked)} /> 可小刀，买家可以出价</label>
      <label>成色<input value={condition} onChange={(e) => setCondition(e.target.value)} /></label>
      <label>
        品类
        <select value={category} onChange={(e) => { setCategoryTouched(true); setCategory(e.target.value); }}>
          <option value="sofa">沙发椅凳</option>
          <option value="table">桌几</option>
          <option value="bed">床具</option>
          <option value="cabinet">柜架</option>
          <option value="other">其他</option>
        </select>
      </label>
      {categoryHint && <p className="meta">{categoryHint}</p>}
      <p className="meta">品质：一般（精品由物业过目后标注）</p>
      <label>
        小区
        <select value={communityId} onChange={(e) => setCommunityId(e.target.value)} required>
          {cities.flatMap((c) => c.communities.map((x) => (
            <option key={x.id} value={x.id}>{c.name} · {x.name}</option>
          )))}
        </select>
      </label>
      <label><input type="checkbox" checked={offersDelivery} onChange={(e) => setOffersDelivery(e.target.checked)} /> 可送货</label>
      <label><input type="checkbox" checked={recyclable} onChange={(e) => setRecyclable(e.target.checked)} /> 卖不掉可交给回收站</label>
      <p className="meta">中介账号发帖会记代发分成 1%。勾选回收后，详情页可一键进站。</p>
      <label>联系电话（游客不可见）<input value={sellerPhone} onChange={(e) => setSellerPhone(e.target.value)} /></label>
      <label>房号（游客不可见）<input value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} /></label>
      <label>
        图片
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) upload(file).catch((err) => setError(err.message));
        }} />
      </label>
      <div className="row">{photoUrls.map((url) => <img key={url} src={url} alt="" style={{ width: 72, height: 72, objectFit: "cover" }} />)}</div>
      {error && <p className="err">{error}</p>}
      <button className="primary" type="submit">提交审核</button>
    </form>
  );
}
