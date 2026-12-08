/**
 * Walks demo personas against a running next server.
 * Usage: npm run dev (other terminal) then npm run walk
 */
const base = process.env.BASE_URL ?? "http://127.0.0.1:3000";

async function json(path: string, init?: RequestInit & { cookie?: string }) {
  const headers = new Headers(init?.headers);
  if (init?.cookie) headers.set("cookie", init.cookie);
  if (init?.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  const res = await fetch(base + path, { ...init, headers });
  const text = await res.text();
  let data: any = {};
  try { data = JSON.parse(text); } catch { data = { text }; }
  return { res, data, cookie: res.headers.get("set-cookie") ?? init?.cookie };
}

async function login(email: string) {
  const { res, data, cookie } = await json("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password: "demo12345" }),
  });
  if (!res.ok) throw new Error(`login ${email}: ${data.error}`);
  const token = cookie?.match(/ug_session=([^;]+)/)?.[1];
  return { cookie: token ? `ug_session=${token}` : cookie ?? "", user: data.user };
}

async function html(path: string, cookie?: string) {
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
  if (!web.text.includes("卖家小陈") || !mobile.text.includes("卖家小陈")) {
    throw new Error("session did not persist across /web and /m");
  }

  for (const email of ["buyer@local.test", "courier@local.test", "property@local.test", "admin@local.test"]) {
    const session = await login(email);
    const page = await html("/web", session.cookie);
    if (page.status !== 200) throw new Error(`${email} cannot open /web`);
    const m = await html("/m", session.cookie);
    if (m.status !== 200) throw new Error(`${email} cannot open /m`);
  }

  const ads = await json("/api/ads?placement=list_feed");
  if (!ads.res.ok) throw new Error("ad serve failed");

  console.log("Persona walk OK: guest + five roles on /web and /m, shared session, ads served.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
