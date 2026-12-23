import { cacheGet, cacheSet, logSpend } from "./cache";
import { mindcaseSpendAllowed } from "./credits";
import { mindcaseKey, mindcaseLive } from "./mindcase-env";
import { hostnameOf, sourceKind } from "./sources";
import type { Evidence } from "./types";

const API = "https://api.mindcase.co/v1";

export { mindcaseKey, mindcaseLive };

type RunResponse = {
  job_id?: string;
  status?: string;
  data?: Record<string, unknown>[];
  truncated?: boolean;
  error?: string | { message?: string };
  usd_charged?: number;
};

async function poll(jobId: string): Promise<RunResponse> {
  const deadline = Date.now() + 45_000;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 2000));
    const res = await fetch(`${API}/jobs/${jobId}/results`, {
      headers: { Authorization: `Bearer ${mindcaseKey()}` },
      cache: "no-store",
    });
    const body = (await res.json()) as RunResponse;
    if (body.status === "completed") return body;
    if (body.status && ["failed", "cancelled", "rejected_balance"].includes(body.status)) {
      throw new Error(typeof body.error === "string" ? body.error : "Mindcase gagal");
    }
  }
  throw new Error("Mindcase masih berjalan terlalu lama");
}

export async function runMindcase(
  apiId: string,
  params: Record<string, unknown>,
  cacheKey: string,
  ttlSeconds: number,
  estimateUsd: number,
): Promise<{ rows: Record<string, unknown>[]; cached: boolean; usd: number; blocked: boolean }> {
  const cached = await cacheGet<Record<string, unknown>[]>(cacheKey);
  if (cached) {
    await logSpend(apiId, 0, true);
    return { rows: cached, cached: true, usd: 0, blocked: false };
  }
  if (!mindcaseLive()) return { rows: [], cached: false, usd: 0, blocked: false };
  if (!(await mindcaseSpendAllowed())) return { rows: [], cached: false, usd: 0, blocked: true };

  const res = await fetch(`${API}/data/${apiId}/run?wait=true&wait_timeout=50`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${mindcaseKey()}`,
      "Content-Type": "application/json",
      "Idempotency-Key": cacheKey.slice(0, 64),
    },
    body: JSON.stringify({ params }),
    cache: "no-store",
  });
  const body = (await res.json()) as RunResponse;
  if (!res.ok) {
    const message =
      typeof body.error === "string" ? body.error : body.error?.message || `Mindcase HTTP ${res.status}`;
    throw new Error(message);
  }
  let result = body;
  if (body.status && body.status !== "completed" && body.job_id) {
    result = await poll(body.job_id);
  }
  const rows = Array.isArray(result.data) ? result.data : [];
  await cacheSet(cacheKey, rows, ttlSeconds);
  const usd = typeof result.usd_charged === "number" ? result.usd_charged : estimateUsd;
  await logSpend(apiId, usd, false);
  return { rows, cached: false, usd, blocked: false };
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function rowsToEvidence(rows: Record<string, unknown>[], fallbackSource: string): Evidence[] {
  const out: Evidence[] = [];
  for (const row of rows) {
    const url = text(row.url) || text(row.link) || text(row.articleUrl) || text(row.finalUrl) || text(row.tweetUrl) || text(row.postUrl);
    if (!url.startsWith("http")) continue;
    const title = text(row.title) || text(row.tweetText).slice(0, 90) || text(row.text).slice(0, 90) || url;
    const excerpt =
      text(row.excerpt) ||
      text(row.snippet) ||
      text(row.markdown).slice(0, 420) ||
      text(row.description) ||
      text(row.tweetText) ||
      text(row.text).slice(0, 420);
    out.push({
      title: title.slice(0, 180),
      url,
      source: text(row.source) || text(row.siteName) || text(row.domain) || hostnameOf(url) || fallbackSource,
      excerpt: excerpt.slice(0, 500),
      kind: sourceKind(url),
    });
  }
  const seen = new Set<string>();
  return out.filter((item) => {
    if (seen.has(item.url)) return false;
    seen.add(item.url);
    return true;
  });
}
