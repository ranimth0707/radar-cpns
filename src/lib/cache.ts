import { sql } from "./db";
import { newId } from "./crypto";

export async function cacheGet<T>(key: string): Promise<T | null> {
  const rows = await sql<{ payload: string; expires_at: string | Date }>(
    "select payload, expires_at from api_cache where cache_key = $1",
    [key],
  );
  const row = rows[0];
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await sql("delete from api_cache where cache_key = $1", [key]);
    return null;
  }
  try {
    return JSON.parse(row.payload) as T;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, payload: unknown, ttlSeconds: number): Promise<void> {
  const expires = new Date(Date.now() + ttlSeconds * 1000).toISOString();
  await sql(
    `insert into api_cache (cache_key, payload, expires_at)
     values ($1, $2, $3)
     on conflict (cache_key) do update set payload = excluded.payload, expires_at = excluded.expires_at`,
    [key, JSON.stringify(payload), expires],
  );
}

export async function logSpend(apiId: string, usd: number, cached: boolean): Promise<void> {
  await sql("insert into spend_log (id, api_id, usd, cached) values ($1, $2, $3, $4)", [
    newId(),
    apiId,
    usd,
    cached,
  ]);
}
