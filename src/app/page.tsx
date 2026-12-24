import Link from "next/link";
import { SheetArt, TalkArt } from "@/components/Art";
import { CheckForm } from "@/components/CheckForm";
import { Countdown, CountdownStrip, Schedule } from "@/components/Countdown";
import { Icon } from "@/components/Icon";
import { loadFeed } from "@/lib/feed";
import { formatDate } from "@/lib/timeline";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const feed = await loadFeed().catch(() => ({ items: [], mode: "contoh" as const, cached: false }));

  return (
    <>
      <div className="home">
        <CountdownStrip />
        <section className="hero" data-color="kuning">
          <h1 className="intro">Dapat kabar CPNS dari grup? Cek dulu di sini.</h1>
          <CheckForm />
        </section>
        <Countdown />
      </div>

      <nav className="doors" aria-label="Persiapan seleksi">
        <Link href="/latihan">
          <strong>Latihan soal SKD</strong>
          <span>9 soal tanpa akun, langsung ada pembahasan.</span>
          <span className="go">Mulai latihan <Icon name="panah" /></span>
          <SheetArt />
        </Link>
        <Link href="/tanya">
          <strong>Tanya aturan seleksi</strong>
          <span>Masa sanggah, passing grade, dokumen, dan sumbernya.</span>
          <span className="go">Ajukan pertanyaan <Icon name="panah" /></span>
          <TalkArt />
        </Link>
      </nav>

      <div className="news block">
        <Schedule />
        <section className="kabar">
          <h2>Kabar terbaru</h2>
          {feed.mode === "contoh" ? <p className="small muted">Arsip pilihan. Pembaruan otomatis belum aktif.</p> : null}
          <ul className="rows">
            {feed.items.slice(0, 6).map((item) => (
              <li key={item.url}>
                <div className="tag" data-kind={item.kind}>
                  {item.source}{item.publishedAt ? ` · ${formatDate(item.publishedAt)}` : ""}
                </div>
                <a href={item.url} target="_blank" rel="noreferrer">{item.title}</a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
