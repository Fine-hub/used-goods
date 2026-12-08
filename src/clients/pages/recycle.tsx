"use client";

import { useEffect, useState } from "react";
import { statusLabel, yuan } from "@/clients/ui/bits";
import { useMe } from "@/clients/ui/chrome";

export function RecycleScreen() {
  const { user } = useMe();
  const [tickets, setTickets] = useState<any[]>([]);
  const [collectors, setCollectors] = useState<any[]>([]);
  const [quote, setQuote] = useState("50");

  async function load() {
    const res = await fetch("/api/recycle");
    const data = await res.json();
    setTickets(data.tickets ?? []);
    if (user?.roles.includes("recycler") || user?.roles.includes("platform_admin")) {
      const c = await fetch("/api/collectors").then((r) => r.json());
      setCollectors(c.collectors ?? []);
    }
  }
  useEffect(() => { if (user) load(); }, [user]);

  if (!user) return <p className="meta">登录后查看回收联动。</p>;

  return (
    <div>
      <section className="hero-shop">
        <h1>卖不掉，就进回收链</h1>
        <p>个人 / 中介申请 → 本城回收站报价 → 收废品的上门。物业能看见本小区清运。</p>
      </section>
      <div className="panel">
        {tickets.map((t) => (
          <div key={t.id} className="card" style={{ marginBottom: 12 }}>
            <div className="body">
              <h3>{t.listing.title}</h3>
              <p className="meta">{statusLabel(t.status)} {t.quoteFen != null ? `· 报价 ${yuan(t.quoteFen)}` : ""} · {t.recycler?.name ?? "待回收站"} {t.collector?.name ? `· ${t.collector.name}` : ""}</p>
              <div className="row">
                {user.roles.includes("recycler") && ["requested", "quoted"].includes(t.status) && (
                  <>
                    <input type="number" value={quote} onChange={(e) => setQuote(e.target.value)} style={{ maxWidth: 100 }} />
                    <button className="primary" type="button" onClick={async () => {
                      await fetch(`/api/recycle/${t.id}/quote`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ quoteFen: Math.round(Number(quote) * 100) }),
                      });
                      load();
                    }}>报价（元）</button>
                  </>
                )}
                {t.status === "quoted" && (
                  <button className="ghost" type="button" onClick={async () => {
                    await fetch(`/api/recycle/${t.id}/accept`, { method: "POST" });
                    load();
                  }}>接受报价</button>
                )}
                {t.status === "accepted" && user.roles.includes("recycler") && (
                  <>
                    <select id={`col-${t.id}`} defaultValue={collectors[0]?.id ?? ""}>
                      {collectors.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <button className="ghost" type="button" onClick={async () => {
                      const sel = document.getElementById(`col-${t.id}`) as HTMLSelectElement;
                      await fetch(`/api/recycle/${t.id}/assign`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ collectorId: sel.value }),
                      });
                      load();
                    }}>派收废品的</button>
                  </>
                )}
                {user.roles.includes("collector") && t.collectorId === user.id && t.status === "assigned" && (
                  <button className="primary" type="button" onClick={async () => {
                    await fetch(`/api/recycle/${t.id}/status`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "picked_up" }) });
                    load();
                  }}>已上门取走</button>
                )}
                {user.roles.includes("collector") && t.collectorId === user.id && t.status === "picked_up" && (
                  <button className="primary" type="button" onClick={async () => {
                    await fetch(`/api/recycle/${t.id}/status`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "recycled" }) });
                    load();
                  }}>已入站</button>
                )}
              </div>
            </div>
          </div>
        ))}
        {tickets.length === 0 && <p className="meta">还没有回收单。卖不掉的家具可在详情页申请进站。</p>}
      </div>
    </div>
  );
}
