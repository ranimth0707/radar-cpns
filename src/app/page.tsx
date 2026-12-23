import Link from "next/link";
import { Countdown } from "@/components/Countdown";
import { loadFeed } from "@/lib/feed";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const feed = await loadFeed().catch(() => ({ items: [], mode: "contoh" as const, cached: false }));

  return (
    <div>
      <section style={{ paddingTop: 8 }}>
        <p className="pill">Buat pejuang CPNS 2026</p>
        <h1 style={{ fontSize: 34, lineHeight: 1.1, margin: "12px 0 8px" }}>
          Jangan telan info CPNS mentah-mentah.
        </h1>
        <p className="muted" style={{ fontSize: 16, lineHeight: 1.5 }}>
          Tempel pesan yang beredar, tanya aturan yang bikin bingung, lalu latihan SKD.
          Setiap jawaban kami kasih tautan sumbernya, biar kamu yang nilai.
        </p>
        <div style={{ display: "grid", gap: 8, marginTop: 16 }}>
          <Link className="btn" href="/cek">Cek pesan atau tautan</Link>
          <Link className="btn btn-ghost" href="/tanya">Tanya apa pun soal CPNS</Link>
          <Link className="btn btn-ghost" href="/latihan">Coba latihan SKD gratis</Link>
        </div>
      </section>

      <Countdown />

      <section style={{ marginTop: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <h2 style={{ fontSize: 20, margin: 0 }}>Kabar terbaru</h2>
          <span className="muted" style={{ fontSize: 12 }}>
            {feed.mode === "contoh" ? "Data contoh" : feed.cached ? "Dari cache" : "Baru diambil"}
          </span>
        </div>
        <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
          {feed.items.map((item) => (
            <a key={item.url} href={item.url} target="_blank" rel="noreferrer" className="card" style={{ textDecoration: "none" }}>
              <div className="muted" style={{ fontSize: 12 }}>{item.source}{item.publishedAt ? ` · ${item.publishedAt}` : ""}</div>
              <div style={{ fontWeight: 750, marginTop: 4 }}>{item.title}</div>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
