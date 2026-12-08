"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { withPrefix, otherClient } from "@/clients/paths";
import { yuan } from "@/clients/ui/bits";
import type { PublicUser } from "@/identity/service";

export function useMe() {
  const [user, setUser] = useState<PublicUser | null | undefined>(undefined);
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    fetch("/api/me").then((r) => r.json()).then((d) => setUser(d.user));
    fetch("/api/notifications")
      .then((r) => r.json())
      .then((d) => setUnread(d.unread ?? 0))
      .catch(() => setUnread(0));
  }, []);
  return { user, unread };
}

export function TopBar({ prefix }: { prefix: "/web" | "/m" }) {
  const { user, unread } = useMe();
  const p = (path: string) => withPrefix(prefix, path);
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = prefix;
  }
  return (
    <header className="topbar">
      <Link className="brand" href={prefix}>邻里<span>家具</span></Link>
      <nav className="nav">
        <span className="web-only-nav">
          <Link href={p("/")}>逛逛</Link>
          {user && <Link href={p("/favorites")}>收藏</Link>}
          {user && (
            <Link href={p("/orders")}>
              订单{unread > 0 && <span className="badge">{unread}</span>}
            </Link>
          )}
          {user && <Link href={p("/commerce")}>生意</Link>}
          <Link href={p("/network")}>联动</Link>
          {user && (user.roles.includes("recycler") || user.roles.includes("collector") || user.roles.includes("agent") || user.roles.includes("property") || user.roles.includes("seller")) && (
            <Link href={p("/recycle")}>回收</Link>
          )}
          {user?.roles.includes("courier") && <Link href={p("/jobs")}>送货</Link>}
          {user && (user.roles.includes("property") || user.roles.includes("platform_admin")) && (
            <Link href={p("/moderation")}>审核</Link>
          )}
          {prefix === "/web" && user?.roles.includes("platform_admin") && <Link href={p("/admin/ads")}>广告位</Link>}
          {prefix === "/web" && user?.roles.includes("platform_admin") && <Link href={p("/admin/places")}>小区</Link>}
          {prefix === "/web" && (user?.roles.includes("property") || user?.roles.includes("platform_admin")) && (
            <Link href={p("/complaints")}>投诉</Link>
          )}
        </span>
        {user && (
          <Link className="wallet-chip" href={p("/commerce")}>{yuan(user.promoBalanceFen ?? 0)} 推广金</Link>
        )}
        <Link className="btn primary" href={p("/listings/new")}>免费发布</Link>
        {!user && <Link href={p("/login")}>登录</Link>}
        {!user && <Link href={p("/register")}>注册</Link>}
        {user && <button type="button" onClick={logout}>{user.name}</button>}
        <Link className="switch" href={prefix === "/web" ? "/m" : "/web?desktop=1"}>
          {prefix === "/web" ? "手机版" : "电脑版"}
        </Link>
      </nav>
    </header>
  );
}

export function BottomNav({ prefix }: { prefix: "/m" }) {
  const p = (path: string) => withPrefix(prefix, path);
  return (
    <nav className="bottom-nav">
      <Link href={p("/")}>首页</Link>
      <Link href={p("/listings/new")}>卖货</Link>
      <Link href={p("/favorites")}>收藏</Link>
      <Link href={p("/orders")}>订单</Link>
      <Link href={p("/recycle")}>回收</Link>
    </nav>
  );
}

export function otherHref(prefix: "/web" | "/m") {
  return otherClient(prefix);
}
