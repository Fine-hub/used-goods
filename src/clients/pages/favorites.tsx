"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { withPrefix } from "@/clients/paths";
import { yuan } from "@/clients/ui/bits";

export function FavoritesScreen({ prefix }: { prefix: "/web" | "/m" }) {
  const [rows, setRows] = useState<any[]>([]);
  useEffect(() => {
    fetch("/api/favorites").then((r) => r.json()).then((d) => setRows(d.favorites ?? []));
  }, []);
  return (
    <div className="panel">
      <h2>下次再买也不丢</h2>
      <p className="meta">收藏是你的意向名单，也方便我们以后做复购提醒。</p>
      {rows.map((f) => (
        <Link key={f.listingId} className="card" href={withPrefix(prefix, `/listings/${f.listingId}`)} style={{ marginBottom: 12 }}>
          <div className="body">
            <h3>{f.listing.title}</h3>
            <p className="meta">{yuan(f.listing.priceFen)} · {f.listing.community?.name}</p>
          </div>
        </Link>
      ))}
      {rows.length === 0 && (
        <div className="empty">
          <p>还没有收藏。逛的时候点一下，周末看货不迷路。</p>
        </div>
      )}
    </div>
  );
}
