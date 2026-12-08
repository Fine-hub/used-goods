export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

export function sessionCookieSecure(): boolean {
  if (process.env.SESSION_SECURE === "true") return true;
  if (process.env.SESSION_SECURE === "false") return false;
  return isProduction();
}

export function debugRoutesAllowed(): boolean {
  if (process.env.ALLOW_DEBUG_ROUTES === "true") return true;
  return !isProduction();
}

export function assertProductionSecrets(): void {
  if (!isProduction()) return;
  const secret = process.env.SESSION_SECRET ?? "";
  if (!secret || secret === "change-me-to-a-long-random-string" || secret.length < 16) {
    throw new Error("SESSION_SECRET must be a long random value in production");
  }
  if (process.env.DATABASE_URL?.includes("file:")) {
    console.warn("DATABASE_URL is SQLite. Use PostgreSQL before opening to the public internet.");
  }
}
