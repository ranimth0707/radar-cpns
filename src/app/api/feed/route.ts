import { loadFeed } from "@/lib/feed";

export const runtime = "nodejs";

export async function GET() {
  try {
    const feed = await loadFeed();
    return Response.json(feed, { headers: { "cache-control": "public, max-age=300" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal memuat kabar";
    return Response.json({ error: message }, { status: 502 });
  }
}
