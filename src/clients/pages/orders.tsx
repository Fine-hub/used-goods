"use client";

import { useEffect, useState } from "react";
import { statusLabel, yuan } from "@/clients/ui/bits";
import { useMe } from "@/clients/ui/chrome";

export function OrdersScreen() {
  const { user } = useMe();
  const [orders, setOrders] = useState<any[]>([]);
  const [couriers, setCouriers] = useState<any[]>([]);
  const [dropoff, setDropoff] = useState("");

  async function load() {
    const res = await fetch("/api/orders");
    const data = await res.json();
    setOrders(data.orders ?? []);
    if (user) {
      const c = await fetch("/api/couriers").then((r) => r.json());
      setCouriers(c.couriers ?? []);
    }
  }
  useEffect(() => { load(); }, [user]);

  async function act(path: string) {
    await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    load();
  }

  async function deliver(orderId: string, courierId: string) {
    await fetch(`/api/orders/${orderId}/delivery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dropoffText: dropoff || "买家小区门口", courierId: courierId || undefined }),
    });
    load();
  }

  return (
    <div>
      <section className="hero-shop">
        <h1>把意向变成成交</h1>
        <p>卖家确认 → 当面看货 → 标记成交。成交后买家评价，卖家可以约送货。</p>
      </section>
      <div className="panel">
      <h2>进行中</h2>
      {orders.map((o) => (
        <div key={o.id} className="card" style={{ marginBottom: 12 }}>
          <div className="body">
            <h3>{o.listing.title}</h3>
            <p className="meta">
              {yuan(o.agreedPriceFen ?? o.listing.priceFen)}
              {o.agreedPriceFen && o.agreedPriceFen !== o.listing.priceFen ? ` · 议价（标价 ${yuan(o.listing.priceFen)}）` : ""}
              {" · "}{statusLabel(o.status)} · {o.kind === "view" ? "看货" : "购买"}
            </p>
            <div className="row">
              {user?.id === o.listing.sellerId && o.status === "requested" && (
                <>
                  <button className="primary" type="button" onClick={() => act(`/api/orders/${o.id}/confirm`)}>确认</button>
                  <button className="danger" type="button" onClick={() => act(`/api/orders/${o.id}/decline`)}>拒绝</button>
                </>
              )}
              {o.status === "confirmed" && (
                <button className="primary" type="button" onClick={() => act(`/api/orders/${o.id}/complete`)}>标记成交</button>
              )}
              {o.status === "completed" && user?.id === o.buyerId && !o.review && (
                <button className="ghost" type="button" onClick={async () => {
                  const rating = Number(window.prompt("评分 1-5", "5"));
                  const body = window.prompt("评价（可空）") ?? "";
                  await fetch(`/api/orders/${o.id}/review`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ rating, body }),
                  });
                  load();
                }}>评价卖家</button>
              )}
              {o.status === "completed" && !o.deliveryJob && user?.id === o.listing.sellerId && (
                <>
                  <input placeholder="送货地址" value={dropoff} onChange={(e) => setDropoff(e.target.value)} />
                  <select id={`c-${o.id}`} defaultValue="">
                    <option value="">暂不派单</option>
                    {couriers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <button className="ghost" type="button" onClick={() => {
                    const sel = document.getElementById(`c-${o.id}`) as HTMLSelectElement;
                    deliver(o.id, sel.value);
                  }}>创建送货</button>
                </>
              )}
            </div>
          </div>
        </div>
      ))}
      {orders.length === 0 && (
        <div className="empty">
          <p>还没有订单。看中的家具先下个意向，电话才会给你。</p>
        </div>
      )}
      </div>
    </div>
  );
}
