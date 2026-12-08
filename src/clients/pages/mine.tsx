"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { withPrefix } from "@/clients/paths";
import { statusLabel, yuan } from "@/clients/ui/bits";

export function MineScreen({ prefix }: { prefix: "/web" | "/m" }) {
  const [listings, setListings] = useState<any[]>([]);
  useEffect(() => {
    fetch("/api/me/listings").then((r) => r.json()).then((d) => setListings(d.listings ?? []));
  }, []);
  return (
    <div>
      <section className="hero-shop">
        <h1>货在架上，才有成交</h1>
        <p>待审请等物业。已发布的帖可以花推广金置顶，周末更容易卖掉。</p>
      </section>
      <div className="panel">
      <h2>我的货架</h2>
      {listings.map((item) => (
        <Link key={item.id} className="card" href={withPrefix(prefix, `/listings/${item.id}`)} style={{ marginBottom: 12 }}>
          <div className="body">
            <h3>{item.featuredUntil && new Date(item.featuredUntil) > new Date() ? <span className="hot">置顶</span> : null}{item.title}</h3>
            <p className="meta">{statusLabel(item.status)} · {yuan(item.priceFen)} · 已发布可点进详情花推广金置顶</p>
            {item.rejectReason && <p className="err">{item.rejectReason}</p>}
          </div>
        </Link>
      ))}
      {listings.length === 0 && (
        <div className="empty">
          <p>还没有上架。发帖免费，审核通过就能被邻居看见。</p>
        </div>
      )}
      </div>
    </div>
  );
}
