"use client";

import { useEffect, useState } from "react";
import { statusLabel } from "@/clients/ui/bits";
import { useMe } from "@/clients/ui/chrome";

export function JobsScreen() {
  const { user } = useMe();
  const [jobs, setJobs] = useState<any[]>([]);
  async function load() {
    const res = await fetch("/api/delivery-jobs");
    const data = await res.json();
    setJobs(data.jobs ?? []);
  }
  useEffect(() => { load(); }, []);

  async function status(id: string, next: "picked_up" | "delivered") {
    await fetch(`/api/delivery-jobs/${id}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    load();
  }

  return (
    <div className="panel">
      <h2>送货任务</h2>
      {jobs.map((j) => (
        <div key={j.id} className="card" style={{ marginBottom: 12 }}>
          <div className="body">
            <h3>{j.order.listing.title}</h3>
            <p className="meta">{statusLabel(j.status)} · {j.dropoffText} {j.feeNote ? `· ${j.feeNote}` : ""}</p>
            {user?.roles.includes("courier") && j.courierId === user.id && j.status === "assigned" && (
              <button className="primary" type="button" onClick={() => status(j.id, "picked_up")}>已取货</button>
            )}
            {user?.roles.includes("courier") && j.courierId === user.id && j.status === "picked_up" && (
              <button className="primary" type="button" onClick={() => status(j.id, "delivered")}>已送达</button>
            )}
          </div>
        </div>
      ))}
      {jobs.length === 0 && <p className="meta">暂无任务。</p>}
    </div>
  );
}
