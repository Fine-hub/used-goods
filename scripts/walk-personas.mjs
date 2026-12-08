const base = process.env.BASE_URL ?? "http://127.0.0.1:3000";

async function json(path, init = {}) {
  const headers = new Headers(init.headers);
  if (init.cookie) headers.set("cookie", init.cookie);
  if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  const res = await fetch(base + path, { ...init, headers });
  const text = await res.text();
  let data = {};
  try { data = JSON.parse(text); } catch { data = { text }; }
  return { res, data, cookie: res.headers.get("set-cookie") ?? init.cookie };
}

async function login(email) {
  const { res, data, cookie } = await json("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password: "demo12345" }),
  });
  if (!res.ok) throw new Error(`login ${email}: ${data.error}`);
  const token = cookie?.match(/ug_session=([^;]+)/)?.[1];
  return { cookie: token ? `ug_session=${token}` : cookie ?? "", user: data.user };
}

async function html(path, cookie) {
  const res = await fetch(base + path, { headers: cookie ? { cookie } : {} });
  const text = await res.text();
  return { status: res.status, text };
}

async function main() {
  const pages = await Promise.all(["/web", "/m"].map((p) => html(p)));
  for (const page of pages) {
    if (page.status !== 200 || !page.text.includes("同城二手家具")) {
      throw new Error("feed page missing");
    }
  }

  const guestList = await json("/api/listings");
  if (!guestList.res.ok) throw new Error("guest listings failed");
  const guestPost = await json("/api/listings", { method: "POST", body: JSON.stringify({ title: "x", priceFen: 1 }) });
  if (guestPost.res.status !== 401) throw new Error(`guest write should 401, got ${guestPost.res.status}`);

  const seller = await login("seller@local.test");
  const web = await html("/web", seller.cookie);
  const mobile = await html("/m", seller.cookie);
  if (web.status !== 200 || mobile.status !== 200) {
    throw new Error("seller cannot open /web and /m");
  }
  const meOnWeb = await json("/api/me", { cookie: seller.cookie });
  const meOnMobile = await json("/api/me", { cookie: seller.cookie });
  if (meOnWeb.data.user?.email !== "seller@local.test" || meOnMobile.data.user?.email !== "seller@local.test") {
    throw new Error("session did not persist across /web and /m");
  }

  const personas = [
    { email: "buyer@local.test", paths: ["/web", "/m", "/web/orders", "/m/orders"] },
    { email: "courier@local.test", paths: ["/web/jobs", "/m/jobs"] },
    { email: "property@local.test", paths: ["/web/moderation", "/m/moderation", "/web/complaints"] },
    { email: "admin@local.test", paths: ["/web/admin/ads", "/web/admin/places"] },
  ];
  for (const persona of personas) {
    const session = await login(persona.email);
    for (const path of persona.paths) {
      const page = await html(path, session.cookie);
      if (page.status !== 200) throw new Error(`${persona.email} cannot open ${path}`);
    }
  }

  const ads = await json("/api/ads?placement=list_feed");
  if (!ads.res.ok) throw new Error("ad serve failed");

  console.log("Persona walk OK: guest + five roles on /web and /m, shared session, ads served.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
