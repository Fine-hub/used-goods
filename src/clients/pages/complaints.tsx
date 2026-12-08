"use client";

import { useEffect, useState } from "react";
import { statusLabel } from "@/clients/ui/bits";

export function ComplaintsScreen() {
  const [rows, setRows] = useState<any[]>([]);
  async function load() {
    const res = await fetch("/api/complaints");
    const data = await res.json();
    setRows(data.complaints ?? []);
  }
  useEffect(() => { load(); }, []);

  async function act(id: string, action: "resolve" | "escalate") {
    await fetch(`/api/complaints/${id}/${action}`, { method: "POST" });
    load();
  }

  return (
    <div className="panel">
      <h2>投诉</h2>
      <table className="table">
        <thead><tr><th>小区</th><th>内容</th><th>状态</th><th /></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>{r.community?.name}</td>
              <td>{r.body}</td>
              <td>{statusLabel(r.status)}</td>
              <td>
                {r.status === "open" && (
                  <>
                    <button className="ghost" type="button" onClick={() => act(r.id, "resolve")}>处理</button>
                    <button className="ghost" type="button" onClick={() => act(r.id, "escalate")}>升级</button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
