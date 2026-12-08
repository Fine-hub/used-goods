"use client";

import { useEffect, useState } from "react";
import { statusLabel } from "@/clients/ui/bits";

export function ModerationScreen({ compact }: { compact?: boolean }) {
  const [listings, setListings] = useState<any[]>([]);
  async function load() {
    const res = await fetch("/api/moderation/queue");
    const data = await res.json();
    setListings(data.listings ?? []);
  }
  useEffect(() => { load(); }, []);

  async function moderate(id: string, action: "approve" | "reject", quality?: "fine" | "normal") {
    const reason = action === "reject" ? window.prompt("拒绝原因") : undefined;
    if (action === "reject" && !reason) return;
    await fetch(`/api/listings/${id}/moderate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, reason, quality }),
    });
    load();
  }

  return (
    <div className="panel">
      <h2>{compact ? "手机审核" : "物业审核队列"}</h2>
      {compact && <p className="meta">手机上可审批本小区待审帖。广告配置请用电脑版。</p>}
      {listings.map((item) => (
        <div key={item.id} className="card" style={{ marginBottom: 12 }}>
          <div className="body">
            <h3>{item.title}</h3>
            <p className="meta">{item.city?.name} · {item.community?.name} · {statusLabel(item.status)} · 建议品类已填，品质待你认定</p>
            <p>{item.description}</p>
            <div className="row">
              <button className="primary" type="button" onClick={() => moderate(item.id, "approve")}>通过 · 一般</button>
              <button className="gold" type="button" onClick={() => moderate(item.id, "approve", "fine")}>通过并标精品</button>
              <button className="danger" type="button" onClick={() => moderate(item.id, "reject")}>拒绝</button>
            </div>
          </div>
        </div>
      ))}
      {listings.length === 0 && <p className="meta">没有待审帖子（未绑定小区的物业也看不到任何帖）。</p>}
    </div>
  );
}
