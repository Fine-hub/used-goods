import { Client } from "pg";

/** Optional live check when DATABASE_URL is PostgreSQL (public deploy). */
export async function pingPostgres(url: string): Promise<boolean> {
  const client = new Client({ connectionString: url });
  await client.connect();
  await client.query("SELECT 1");
  await client.end();
  return true;
}
