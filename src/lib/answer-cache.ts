import { sql } from "./db";
import { sha256 } from "./crypto";
import { normalizeText, similarity, tokensOf } from "./faq";

const TTL_SECONDS = 60 * 60 * 24 * 7;

export async function rememberAnswer(kind: "ask" | "cek", text: string, payload: unknown): Promise<void> {
  const normalized = normalizeText(text).slice(0, 500);
  if (normalized.length < 6) return;
  const id = sha256(`${kind}:${normalized}`);
  const expires = new Date(Date.now() + TTL_SECONDS * 1000).toISOString();
  await sql(
    `insert into answer_cache (id, kind, normalized, tokens, payload, expires_at)
     values ($1, $2, $3, $4, $5, $6)
     on conflict (id) do update set payload = excluded.payload, tokens = excluded.tokens, expires_at = excluded.expires_at`,
    [id, kind, normalized, tokensOf(text).join(" "), JSON.stringify(payload), expires],
  );
}

export async function findSimilarAnswer<T>(
  kind: "ask" | "cek",
  text: string,
  threshold = 0.72,
): Promise<{ payload: T; score: number } | null> {
  const normalized = normalizeText(text).slice(0, 500);
  const exact = await sql<{ payload: string }>(
    "select payload from answer_cache where id = $1 and expires_at > now()",
    [sha256(`${kind}:${normalized}`)],
  );
  if (exact[0]) {
    try {
      return { payload: JSON.parse(exact[0].payload) as T, score: 1 };
    } catch {
      return null;
    }
  }

  const rows = await sql<{ normalized: string; payload: string }>(
    "select normalized, payload from answer_cache where kind = $1 and expires_at > now() order by created_at desc limit 200",
    [kind],
  );
  let best: { payload: T; score: number } | null = null;
  for (const row of rows) {
    const score = similarity(text, row.normalized);
    if (score >= threshold && (!best || score > best.score)) {
      try {
        best = { payload: JSON.parse(row.payload) as T, score };
      } catch {
        // skip broken cache rows
      }
    }
  }
  return best;
}

export async function answerCacheCount(): Promise<number> {
  const [row] = await sql<{ n: string }>("select count(*)::text as n from answer_cache where expires_at > now()");
  return Number(row?.n ?? 0);
}
