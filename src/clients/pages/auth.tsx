"use client";

import { useState } from "react";
import { withPrefix } from "@/clients/paths";

export function AuthScreen({ prefix, mode }: { prefix: "/web" | "/m"; mode: "login" | "register" }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const url = mode === "login" ? "/api/auth/login" : "/api/auth/register";
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, name }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "失败");
      return;
    }
    window.location.href = prefix;
  }

  return (
    <div>
      <section className="hero-shop">
        <h1>{mode === "login" ? "回来继续看货" : "注册，本小区就能买卖"}</h1>
        <p>游客只能逛。登录后可下单、看电话、收藏，卖家还能买置顶。</p>
      </section>
      <form className="panel" onSubmit={submit} style={{ maxWidth: 440 }}>
        <h2>{mode === "login" ? "登录" : "创建账号"}</h2>
        {mode === "register" && (
          <label>怎么称呼<input value={name} onChange={(e) => setName(e.target.value)} required /></label>
        )}
        <label>邮箱<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label>密码（至少 8 位）<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} /></label>
        {error && <p className="err">{error}</p>}
        <button className="primary wide" type="submit">{mode === "login" ? "进入邻里" : "免费注册并开始"}</button>
        <p className="meta">
          {mode === "login" ? (
            <a href={withPrefix(prefix, "/register")}>还没有账号？注册只要邮箱</a>
          ) : (
            <a href={withPrefix(prefix, "/login")}>已经注册过？登录</a>
          )}
        </p>
      </form>
    </div>
  );
}
