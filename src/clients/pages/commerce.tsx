"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { yuan } from "@/clients/ui/bits";
import { useMe } from "@/clients/ui/chrome";

const KIND: Record<string, string> = {
  promo_spend: "置顶花费",
  promo_topup: "推广金充值",
  commission_platform: "平台服务费",
  commission_property: "物业渠道费",
  commission_agent: "中介分成",
};

export function CommerceScreen({ prefix = "/web" }: { prefix?: "/web" | "/m" }) {
  const { user } = useMe();
  const [dash, setDash] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [userId, setUserId] = useState("");
  const [amount, setAmount] = useState("100");
  const [error, setError] = useState("");

  async function load() {
    const d = await fetch("/api/commerce/dashboard").then((r) => r.json());
    setDash(d);
    if (user?.roles.includes("platform_admin")) {
      const w = await fetch("/api/admin/wallet").then((r) => r.json());
      setUsers(w.users ?? []);
      if (!userId && w.users?.[0]) setUserId(w.users[0].id);
    }
  }
  useEffect(() => { if (user) load(); }, [user]);

  if (!user) {
    return (
      <div className="empty">
        <p>登录后看推广金、成交抽成和充值。</p>
        <Link className="btn primary" href={`${prefix}/login`}>去登录</Link>
      </div>
    );
  }

  return (
    <div>
      <section className="hero-shop">
        <h1>把曝光和分成算清楚</h1>
        <p>卖家买置顶，平台和物业吃成交服务费。一期线下收款，运营代记推广金。</p>
      </section>
      <div className="kpis">
        <div className="kpi"><p className="meta">推广金余额</p><strong>{yuan(user.promoBalanceFen ?? 0)}</strong></div>
        {dash?.scope === "seller" ? (
          <div className="kpi"><p className="meta">已投置顶</p><strong>{yuan(dash.promoSpentFen ?? 0)}</strong></div>
        ) : (
          <>
            <div className="kpi"><p className="meta">成交单数</p><strong>{dash?.deals ?? 0}</strong></div>
            <div className="kpi"><p className="meta">成交额 GMV</p><strong>{yuan(dash?.gmvFen ?? 0)}</strong></div>
            <div className="kpi"><p className="meta">平台 5%</p><strong>{yuan(dash?.platformFen ?? 0)}</strong></div>
            <div className="kpi"><p className="meta">物业 2%</p><strong>{yuan(dash?.propertyFen ?? 0)}</strong></div>
            <div className="kpi"><p className="meta">中介 1%</p><strong>{yuan(dash?.agentFen ?? 0)}</strong></div>
          </>
        )}
      </div>
      <div className="panel">
        <h2>置顶套餐</h2>
        <p className="meta">花小钱换列表第一屏。余额不足请让运营充值。</p>
        <div className="row">
          <div className="pack"><strong>急售 3 天</strong><span className="price">¥19</span><span className="meta">周末前卖掉</span></div>
          <div className="pack on"><strong>热卖 7 天</strong><span className="price">¥49</span><span className="meta">覆盖看货高峰</span></div>
        </div>
      </div>
      {user.roles.includes("platform_admin") && (
        <div className="panel">
          <h2>代充推广金</h2>
          <form className="row" onSubmit={async (e) => {
            e.preventDefault();
            const res = await fetch("/api/admin/wallet", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ userId, amountFen: Math.round(Number(amount) * 100) }),
            });
            const data = await res.json();
            if (!res.ok) setError(data.error);
            else { setError(""); load(); }
          }}>
            <select value={userId} onChange={(e) => setUserId(e.target.value)}>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name} · {yuan(u.promoBalanceFen)}</option>)}
            </select>
            <input type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} />
            <button className="primary" type="submit">入账（元）</button>
          </form>
          {error && <p className="err">{error}</p>}
        </div>
      )}
      <div className="panel">
        <h2>流水</h2>
        <table className="table">
          <thead><tr><th>类型</th><th>金额</th><th>备注</th></tr></thead>
          <tbody>
            {(dash?.entries ?? []).map((e: any) => (
              <tr key={e.id}>
                <td>{KIND[e.kind] ?? e.kind}</td>
                <td>{yuan(e.amountFen)}</td>
                <td>{e.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {(dash?.entries ?? []).length === 0 && <p className="meta">还没有流水。成交或置顶后会出现。</p>}
      </div>
    </div>
  );
}
