"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export function PhoneToMobileRedirect() {
  const pathname = usePathname();
  const search = useSearchParams();
  useEffect(() => {
    if (search.get("desktop") === "1") return;
    if (window.innerWidth >= 768) return;
    const next = pathname.replace(/^\/web/, "/m") + (search.toString() ? `?${search}` : "");
    window.location.replace(next);
  }, [pathname, search]);
  return null;
}
