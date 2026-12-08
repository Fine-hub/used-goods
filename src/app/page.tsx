import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default async function Home() {
  const ua = (await headers()).get("user-agent") ?? "";
  const mobile = /Mobile|Android|iPhone|iPad/i.test(ua);
  redirect(mobile ? "/m" : "/web");
}
