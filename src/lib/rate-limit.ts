import { sql } from "./db";

export async function hitRateLimit(
  bucket: string,
  limit: number,
  windowSeconds: number,
): Promise<{ ok: boolean; remaining: number }> {
  const now = new Date();
  const rows = await sql<{ window_start: string | Date; hit_count: number }>(
    "select window_start, hit_count from rate_limits where bucket_key = $1",
    [bucket],
  );
  const row = rows[0];
  const windowStart = row ? new Date(row.window_start) : null;
  const expired = !windowStart || now.getTime() - windowStart.getTime() > windowSeconds * 1000;
  if (!row || expired) {
    await sql(
      `insert into rate_limits (bucket_key, window_start, hit_count)
       values ($1, $2, 1)
       on conflict (bucket_key) do update set window_start = excluded.window_start, hit_count = 1`,
      [bucket, now.toISOString()],
    );
    return { ok: true, remaining: limit - 1 };
  }
  if (row.hit_count >= limit) return { ok: false, remaining: 0 };
  await sql("update rate_limits set hit_count = hit_count + 1 where bucket_key = $1", [bucket]);
  return { ok: true, remaining: Math.max(0, limit - row.hit_count - 1) };
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || "unknown";
}
