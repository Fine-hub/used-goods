export function withPrefix(prefix: "/web" | "/m", path: string): string {
  if (path.startsWith("/api") || path.startsWith("http")) return path;
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${prefix}${clean === "/" ? "" : clean}` || prefix;
}

export function otherClient(prefix: "/web" | "/m"): "/web" | "/m" {
  return prefix === "/web" ? "/m" : "/web";
}
