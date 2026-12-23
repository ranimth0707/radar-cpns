import type { Evidence, FeedItem } from "./types";

export const MOCK_FEED: FeedItem[] = [
  {
    title: "Pendaftaran CPNS 2026 diperpanjang sampai 27 Desember",
    source: "Suara.com",
    url: "https://www.suara.com/lifestyle/2026/12/22/134244/pendaftaran-cpns-diperpanjang-hasil-seleksi-administrasi-jadinya-diumumkan-kapan",
    publishedAt: "2026-12-22",
    kind: "berita",
  },
  {
    title: "Jadwal lengkap seleksi CPNS 2026, dari administrasi sampai SKB",
    source: "CNBC Indonesia",
    url: "https://www.cnbcindonesia.com/news/20261127160017-4-789125/pendaftaran-tutup-21-desember-ini-jadwal-lengkap-seleksi-cpns-2026",
    publishedAt: "2026-11-27",
    kind: "berita",
  },
  {
    title: "Passing grade SKD CPNS 2026: TWK 65, TIU 80, TKP 166",
    source: "CNBC Indonesia",
    url: "https://www.cnbcindonesia.com/news/20261126102942-4-788620/resmi-ini-passing-grade-skd-cpns-2026-cek-nilainya",
    publishedAt: "2026-11-26",
    kind: "berita",
  },
  {
    title: "BKN siapkan pendaftaran CASN 2026 yang lebih sederhana",
    source: "BKN",
    url: "https://www.bkn.go.id/dimulai-27-november-bkn-siapkan-proses-pendaftaran-casn-2026-2027-yang-lebih-sederhana-mudah-dan-transparan/",
    publishedAt: "2026-11-25",
    kind: "resmi",
  },
  {
    title: "Portal pendaftaran resmi SSCASN",
    source: "SSCASN BKN",
    url: "https://sscasn.bkn.go.id/",
    publishedAt: "2026-11-27",
    kind: "resmi",
  },
];

export const MOCK_KNOWLEDGE: Evidence[] = [
  {
    title: "Pendaftaran CPNS diperpanjang, hasil administrasi tetap 5–8 Januari 2027",
    url: "https://www.suara.com/lifestyle/2026/12/22/134244/pendaftaran-cpns-diperpanjang-hasil-seleksi-administrasi-jadinya-diumumkan-kapan",
    source: "Suara.com",
    excerpt:
      "BKN memperpanjang pendaftaran CPNS 2026 sampai 27 Desember 2026 lewat Surat Kepala BKN Nomor 9002/B-KS.04.01/SD/K/2026. Pengumuman hasil seleksi administrasi tetap 5–8 Januari 2027. Masa sanggah 9–11 Januari, pengumuman pasca sanggah 14–16 Januari, SKD 2–21 Februari 2027.",
    kind: "berita",
  },
  {
    title: "Passing grade SKD CPNS 2026",
    url: "https://www.cnbcindonesia.com/news/20261126102942-4-788620/resmi-ini-passing-grade-skd-cpns-2026-cek-nilainya",
    source: "CNBC Indonesia",
    excerpt:
      "KepmenPANRB Nomor 674 Tahun 2026 menetapkan ambang batas kebutuhan umum: TWK minimal 65, TIU minimal 80, TKP minimal 166. Ketiganya harus terpenuhi. Lolos passing grade belum otomatis lanjut SKB karena masih ada pemeringkatan.",
    kind: "berita",
  },
  {
    title: "Keputusan MenPANRB 674 Tahun 2026",
    url: "https://api-rekrutmen.bkn.go.id/portal/api/file/01a212a0-452d-708c-b09b-a2d142a9df97",
    source: "BKN / MenPANRB",
    excerpt:
      "SKD berisi 110 soal: TWK 30, TIU 35, TKP 45. TWK dan TIU bernilai 5 jika benar dan 0 jika salah atau kosong. TKP bernilai 1 sampai 5. Nilai maksimum TWK 150, TIU 175, TKP 225.",
    kind: "resmi",
  },
  {
    title: "Portal SSCASN",
    url: "https://sscasn.bkn.go.id/",
    source: "SSCASN",
    excerpt:
      "Pendaftaran, unggah dokumen, dan cek hasil seleksi hanya lewat akun di sscasn.bkn.go.id. Tidak ada jalur bayar atau orang dalam.",
    kind: "resmi",
  },
  {
    title: "BKN tentang pendaftaran CASN 2026",
    url: "https://www.bkn.go.id/dimulai-27-november-bkn-siapkan-proses-pendaftaran-casn-2026-2027-yang-lebih-sederhana-mudah-dan-transparan/",
    source: "BKN",
    excerpt:
      "Pendaftaran seleksi dijadwalkan mulai 27 November 2026. Proses dibuat lebih sederhana, mudah, dan transparan.",
    kind: "resmi",
  },
];

export function mockSearch(query: string): Evidence[] {
  const q = query.toLowerCase();
  const scored = MOCK_KNOWLEDGE.map((item) => {
    const hay = `${item.title} ${item.excerpt}`.toLowerCase();
    const words = q.split(/\W+/).filter((w) => w.length > 3);
    const score = words.reduce((n, w) => n + (hay.includes(w) ? 1 : 0), 0);
    return { item, score };
  });
  const hits = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score).map((s) => s.item);
  return hits.length ? hits : MOCK_KNOWLEDGE.slice(0, 3);
}
