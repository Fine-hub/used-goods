"use client";

import Link from "next/link";

export function NetworkScreen({ prefix }: { prefix: "/web" | "/m" }) {
  return (
    <div>
      <section className="hero-shop">
        <h1>一座城先跑通，再复制到下一座</h1>
        <p>城市是容器。联动的是人：个人卖货、中介清房、物业审核、回收站托底、收废品的上门。线下招商进驻，线上把单串起来。</p>
      </section>
      <div className="trust">
        <div><strong>1. 个人用户</strong><span>发帖买卖，卖不掉点回收</span></div>
        <div><strong>2. 中介</strong><span>代业主清房，成交拿 1%</span></div>
        <div><strong>3. 物业</strong><span>审本小区帖，看进出货</span></div>
        <div><strong>4. 回收站 + 收废品</strong><span>报价、派单、上门入站</span></div>
      </div>
      <div className="panel">
        <h2>怎么开下一座城</h2>
        <p>后台加城市和小区 → 绑一名物业、一家回收站、几名收废品的和中介。广告和置顶按城投放。功能同一套，靠线下把人拉进来。</p>
        <div className="row">
          <Link className="btn primary" href={`${prefix}/listings/new`}>个人 / 中介发帖</Link>
          <Link className="btn ghost" href={`${prefix}/recycle`}>回收工作台</Link>
        </div>
      </div>
    </div>
  );
}
