"use client";

import { useEffect, useState } from "react";

export function AdminAdsScreen() {
  const [ads, setAds] = useState<any[]>([]);
  const [cities, setCities] = useState<any[]>([]);
  const [title, setTitle] = useState("春季搬家季");
  const [destUrl, setDestUrl] = useState("https://example.com");
  const [placement, setPlacement] = useState("list_feed");
  const [cityId, setCityId] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const [a, c] = await Promise.all([fetch("/api/ads").then((r) => r.json()), fetch("/api/cities").then((r) => r.json())]);
    setAds(a.ads ?? []);
    setCities(c.cities ?? []);
    if (!cityId && c.cities?.[0]) setCityId(c.cities[0].id);
  }
  useEffect(() => { load(); }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const now = new Date();
    const end = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const res = await fetch("/api/ads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        placement, title, destUrl, imageUrl: "", cityId,
        startAt: now.toISOString(), endAt: end.toISOString(), enabled: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error);
    else load();
  }

  async function toggle(id: string, enabled: boolean) {
    await fetch(`/api/ads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled }),
    });
    load();
  }

  return (
    <div className="panel">
      <h2>广告位（仅电脑后台）</h2>
      <form onSubmit={create}>
        <label>标题<input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <label>跳转<input value={destUrl} onChange={(e) => setDestUrl(e.target.value)} /></label>
        <label>
          位置
          <select value={placement} onChange={(e) => setPlacement(e.target.value)}>
            <option value="home_banner">首页</option>
            <option value="list_feed">列表</option>
            <option value="detail_sidebar">详情</option>
          </select>
        </label>
        <label>
          城市
          <select value={cityId} onChange={(e) => setCityId(e.target.value)}>
            {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        {error && <p className="err">{error}</p>}
        <button className="primary" type="submit">投放 30 天</button>
      </form>
      <table className="table">
        <thead><tr><th>标题</th><th>位</th><th>曝光</th><th>点击</th><th>开关</th></tr></thead>
        <tbody>
          {ads.map((ad) => (
            <tr key={ad.id}>
              <td>{ad.title}</td>
              <td>{ad.placement}</td>
              <td>{ad.impressions}</td>
              <td>{ad.clicks}</td>
              <td>
                <button className="ghost" type="button" onClick={() => toggle(ad.id, !ad.enabled)}>
                  {ad.enabled ? "关闭" : "开启"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
