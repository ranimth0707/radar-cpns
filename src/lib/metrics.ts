import { sql } from "./db";
import { newId } from "./crypto";

export async function touchVisitor(visitorId: string, userId: string | null): Promise<void> {
  await sql(
    `insert into visitors (id, user_id, hit_count)
     values ($1, $2, 1)
     on conflict (id) do update set
       last_seen_at = now(),
       hit_count = visitors.hit_count + 1,
       user_id = coalesce(excluded.user_id, visitors.user_id)`,
    [visitorId, userId],
  );
}

export async function trackEvent(
  kind: string,
  visitorId: string | null,
  userId: string | null,
  pathName: string | null,
): Promise<void> {
  await sql("insert into events (id, visitor_id, user_id, kind, path) values ($1, $2, $3, $4, $5)", [
    newId(),
    visitorId,
    userId,
    kind,
    pathName,
  ]);
}

export async function adminStats() {
  const [accounts] = await sql<{ n: string }>("select count(*)::text as n from users");
  const [visitors] = await sql<{ n: string }>("select count(*)::text as n from visitors");
  const [active7] = await sql<{ n: string }>(
    "select count(*)::text as n from visitors where last_seen_at > now() - interval '7 days'",
  );
  const [active1] = await sql<{ n: string }>(
    "select count(*)::text as n from visitors where last_seen_at > now() - interval '1 day'",
  );
  const kinds = await sql<{ kind: string; n: string }>(
    "select kind, count(*)::text as n from events group by kind order by n desc",
  );
  const [spend] = await sql<{ usd: string }>(
    "select coalesce(sum(usd), 0)::text as usd from spend_log where cached = false",
  );
  const [cacheHits] = await sql<{ n: string }>(
    "select count(*)::text as n from spend_log where cached = true",
  );
  const recent = await sql<{ email: string; name: string; created_at: string | Date }>(
    "select email, name, created_at from users order by created_at desc limit 20",
  );
  return {
    registeredAccounts: Number(accounts?.n ?? 0),
    uniqueVisitors: Number(visitors?.n ?? 0),
    activeVisitors7d: Number(active7?.n ?? 0),
    activeVisitors1d: Number(active1?.n ?? 0),
    events: kinds.map((k) => ({ kind: k.kind, count: Number(k.n) })),
    mindcaseUsd: Number(spend?.usd ?? 0),
    cacheHits: Number(cacheHits?.n ?? 0),
    recentAccounts: recent.map((r) => ({
      email: r.email,
      name: r.name,
      createdAt: new Date(r.created_at).toISOString(),
    })),
  };
}
