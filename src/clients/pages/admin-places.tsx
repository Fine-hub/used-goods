"use client";

import { useEffect, useState } from "react";

export function AdminPlacesScreen() {
  const [cities, setCities] = useState<any[]>([]);
  const [cityName, setCityName] = useState("");
  const [communityName, setCommunityName] = useState("");
  const [cityId, setCityId] = useState("");

  async function load() {
    const d = await fetch("/api/cities").then((r) => r.json());
    setCities(d.cities ?? []);
    if (!cityId && d.cities?.[0]) setCityId(d.cities[0].id);
  }
  useEffect(() => { load(); }, []);

  return (
    <div className="panel">
      <h2>城市与小区</h2>
      <form className="row" onSubmit={async (e) => {
        e.preventDefault();
        await fetch("/api/cities", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: cityName }) });
        setCityName("");
        load();
      }}>
        <input placeholder="新城市" value={cityName} onChange={(e) => setCityName(e.target.value)} />
        <button className="primary" type="submit">添加城市</button>
      </form>
      <form className="row" onSubmit={async (e) => {
        e.preventDefault();
        await fetch("/api/communities", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cityId, name: communityName }) });
        setCommunityName("");
        load();
      }}>
        <select value={cityId} onChange={(e) => setCityId(e.target.value)}>
          {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input placeholder="新小区" value={communityName} onChange={(e) => setCommunityName(e.target.value)} />
        <button className="ghost" type="submit">添加小区</button>
      </form>
      {cities.map((c) => (
        <p key={c.id} className="meta">{c.name}：{c.communities.map((x: any) => x.name).join("、") || "暂无小区"}</p>
      ))}
      <BindPanel cities={cities} />
    </div>
  );
}

function BindPanel({ cities }: { cities: any[] }) {
  const [users, setUsers] = useState<any[]>([]);
  const [userId, setUserId] = useState("");
  const [communityId, setCommunityId] = useState("");
  const [bindCityId, setBindCityId] = useState("");

  useEffect(() => {
    fetch("/api/admin/wallet").then((r) => r.json()).then((d) => {
      setUsers(d.users ?? []);
      if (d.users?.[0]) setUserId(d.users[0].id);
    }).catch(() => undefined);
  }, []);
  useEffect(() => {
    const firstCity = cities[0];
    if (firstCity && !bindCityId) setBindCityId(firstCity.id);
    const firstCommunity = firstCity?.communities?.[0];
    if (firstCommunity && !communityId) setCommunityId(firstCommunity.id);
  }, [cities]);

  const communities = cities.flatMap((c) => c.communities.map((x: any) => ({ ...x, cityName: c.name })));

  async function bind(kind: "property" | "agent" | "recycler") {
    if (kind === "recycler") {
      await fetch(`/api/admin/users/${userId}/recycler-cities`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cityIds: [bindCityId] }),
      });
      return;
    }
    const path = kind === "property" ? "communities" : "agent-communities";
    await fetch(`/api/admin/users/${userId}/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ communityIds: [communityId] }),
    });
  }

  if (!users.length) return null;
  return (
    <div style={{ marginTop: 24 }}>
      <h2>入驻绑定</h2>
      <p className="meta">开新城：先加城市小区，再绑物业、中介、回收站。收废品的只需赋 collector 角色。</p>
      <div className="row">
        <select value={userId} onChange={(e) => setUserId(e.target.value)}>
          {users.map((u) => <option key={u.id} value={u.id}>{u.name} · {u.email}</option>)}
        </select>
        <select value={communityId} onChange={(e) => setCommunityId(e.target.value)}>
          {communities.map((c: any) => <option key={c.id} value={c.id}>{c.cityName} · {c.name}</option>)}
        </select>
        <select value={bindCityId} onChange={(e) => setBindCityId(e.target.value)}>
          {cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="row">
        <button className="ghost" type="button" onClick={() => bind("property")}>绑物业到小区</button>
        <button className="ghost" type="button" onClick={() => bind("agent")}>绑中介到小区</button>
        <button className="primary" type="button" onClick={() => bind("recycler")}>绑回收站到城市</button>
      </div>
    </div>
  );
}
