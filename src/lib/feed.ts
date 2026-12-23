import { mindcaseLive, runMindcase } from "./mindcase";
import { MOCK_FEED } from "./mock";
import { hostnameOf, sourceKind } from "./sources";
import type { FeedItem } from "./types";

export async function loadFeed(): Promise<{ items: FeedItem[]; mode: "live" | "contoh"; cached: boolean }> {
  if (!mindcaseLive()) return { items: MOCK_FEED, mode: "contoh", cached: false };

  const news = await runMindcase(
    "google/news",
    { query: "CPNS 2026 OR SSCASN OR SKD CPNS", maxResults: 8, timeframe: "7d", region_language: "ID:id" },
    "feed:news:cpns",
    60 * 60 * 12,
    0.016,
  );
  const search = await runMindcase(
    "web/search",
    {
      query: ["pengumuman CPNS 2026"],
      maxResults: 5,
      country: "id",
      includeDomains: ["bkn.go.id", "sscasn.bkn.go.id", "menpan.go.id"],
    },
    "feed:official:cpns",
    60 * 60 * 12,
    0.005,
  );

  const items: FeedItem[] = [];
  for (const row of news.rows) {
    const url = String(row.articleUrl ?? row.url ?? "");
    if (!url.startsWith("http")) continue;
    items.push({
      title: String(row.title ?? "Berita CPNS"),
      source: String(row.source ?? hostnameOf(url)),
      url,
      publishedAt: String(row.publishedAt ?? ""),
      kind: sourceKind(url),
    });
  }
  for (const row of search.rows) {
    const url = String(row.url ?? "");
    if (!url.startsWith("http")) continue;
    items.push({
      title: String(row.title ?? "Pengumuman"),
      source: String(row.domain ?? hostnameOf(url)),
      url,
      publishedAt: String(row.publishedDate ?? ""),
      kind: sourceKind(url),
    });
  }
  const seen = new Set<string>();
  const unique = items.filter((item) => {
    if (seen.has(item.url)) return false;
    seen.add(item.url);
    return true;
  });
  return {
    items: unique.length ? unique.slice(0, 10) : MOCK_FEED,
    mode: unique.length ? "live" : "contoh",
    cached: news.cached && search.cached,
  };
}
