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

async function poll(jobId: string, deadline: number): Promise<RunResponse> {
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 2000));
    const res = await fetch(`${API}/jobs/${jobId}/results`, {
      headers: { Authorization: `Bearer ${mindcaseKey()}` },
      cache: "no-store",
      signal: AbortSignal.timeout(Math.max(1000, deadline - Date.now())),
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
  timeoutMs = 25_000,
): Promise<{ rows: Record<string, unknown>[]; cached: boolean; usd: number; blocked: boolean }> {
  const cached = await cacheGet<Record<string, unknown>[]>(cacheKey);
  if (cached) {
    await logSpend(apiId, 0, true);
    return { rows: cached, cached: true, usd: 0, blocked: false };
  }
  if (!mindcaseLive()) return { rows: [], cached: false, usd: 0, blocked: false };
  if (!(await mindcaseSpendAllowed())) return { rows: [], cached: false, usd: 0, blocked: true };

  const deadline = Date.now() + timeoutMs;
  let result: RunResponse;
  try {
    const waitSeconds = Math.max(1, Math.floor(timeoutMs / 1000) - 2);
    const res = await fetch(`${API}/data/${apiId}/run?wait=true&wait_timeout=${waitSeconds}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${mindcaseKey()}`,
        "Content-Type": "application/json",
        "Idempotency-Key": cacheKey.slice(0, 64),
      },
      body: JSON.stringify({ params }),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    result = (await res.json()) as RunResponse;
    if (!res.ok) {
      const message =
        typeof result.error === "string" ? result.error : result.error?.message || `Mindcase HTTP ${res.status}`;
      throw new Error(message);
    }
    if (result.status && result.status !== "completed" && result.job_id) {
      result = await poll(result.job_id, deadline);
    }
  } catch (error) {
    // Pekerjaan yang ditinggal karena kelamaan tetap bisa ditagih, jadi catat perkiraannya.
    if (Date.now() >= deadline - 1000) await logSpend(apiId, estimateUsd, false);
    throw error;
  }
  const rows = Array.isArray(result.data) ? result.data : [];
  await cacheSet(cacheKey, rows, ttlSeconds);
  const usd = typeof result.usd_charged === "number" ? result.usd_charged : estimateUsd;
  await logSpend(apiId, usd, false);
  return { rows, cached: false, usd, blocked: false };
}

/** Satu langkah yang gagal tidak boleh menjatuhkan seluruh jawaban. */
export async function tryMindcase(...args: Parameters<typeof runMindcase>) {
  try {
    return { ...(await runMindcase(...args)), failed: false };
  } catch (error) {
    console.error(`Mindcase ${args[0]} gagal:`, error instanceof Error ? error.message : "tidak diketahui");
    return { rows: [], cached: false, usd: 0, blocked: false, failed: true };
  }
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
      text(row.markdown).slice(0, 1500) ||
      text(row.description) ||
      text(row.tweetText) ||
      text(row.text).slice(0, 1500);
    out.push({
      title: title.slice(0, 180),
      url,
      source: text(row.source) || text(row.siteName) || text(row.domain) || hostnameOf(url) || fallbackSource,
      excerpt: excerpt.slice(0, 1500),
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
