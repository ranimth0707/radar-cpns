import type { AskResult, CheckResult, Evidence } from "./types";
import { canVerify, isScam, supportsClaim } from "./verdict.ts";

export type FaqEntry = {
  id: string;
  kind: "ask" | "cek";
  prompts: string[];
  answer: string;
  evidence: Evidence[];
  verdict?: CheckResult["verdict"];
};

const SRC = {
  jadwal: {
    title: "Pendaftaran CPNS diperpanjang, hasil administrasi tetap 5–8 Januari 2027",
    url: "https://www.suara.com/lifestyle/2026/12/22/134244/pendaftaran-cpns-diperpanjang-hasil-seleksi-administrasi-jadinya-diumumkan-kapan",
    source: "Suara.com",
    excerpt:
      "Pendaftaran CPNS 2026 diperpanjang sampai 27 Desember 2026. Hasil seleksi administrasi tetap 5–8 Januari 2027. Masa sanggah 9–11 Januari, pasca sanggah 14–16 Januari, SKD 2–21 Februari 2027.",
    kind: "berita" as const,
  },
  passing: {
    title: "Passing grade SKD CPNS 2026",
    url: "https://www.cnbcindonesia.com/news/20261126102942-4-788620/resmi-ini-passing-grade-skd-cpns-2026-cek-nilainya",
    source: "CNBC Indonesia",
    excerpt:
      "Kebutuhan umum: TWK minimal 65, TIU minimal 80, TKP minimal 166. Ketiganya wajib. Lolos passing grade belum otomatis lanjut SKB.",
    kind: "berita" as const,
  },
  kepmen: {
    title: "Keputusan MenPANRB 674 Tahun 2026",
    url: "https://api-rekrutmen.bkn.go.id/portal/api/file/01a212a0-452d-708c-b09b-a2d142a9df97",
    source: "BKN / MenPANRB",
    excerpt:
      "SKD 110 soal: TWK 30, TIU 35, TKP 45. Nilai SKD 2024 bisa dipakai dengan syarat, termasuk lulus administrasi 2026 dan memenuhi ambang batas 2026.",
    kind: "resmi" as const,
  },
  sscasn: {
    title: "Portal SSCASN",
    url: "https://sscasn.bkn.go.id/",
    source: "SSCASN",
    excerpt: "Pendaftaran, unggah dokumen, dan cek hasil hanya lewat akun di sscasn.bkn.go.id. Tidak ada jalur bayar.",
    kind: "resmi" as const,
  },
  bkn: {
    title: "BKN tentang pendaftaran CASN 2026",
    url: "https://www.bkn.go.id/dimulai-27-november-bkn-siapkan-proses-pendaftaran-casn-2026-2027-yang-lebih-sederhana-mudah-dan-transparan/",
    source: "BKN",
    excerpt: "Pendaftaran seleksi dijadwalkan mulai 27 November 2026.",
    kind: "resmi" as const,
  },
};

export const FAQ: FaqEntry[] = [
  {
    id: "passing",
    kind: "ask",
    prompts: [
      "berapa passing grade skd",
      "passing grade skd kebutuhan umum",
      "nilai minimum twk tiu tkp",
      "ambang batas skd 2026",
    ],
    answer:
      "Untuk kebutuhan umum, passing grade SKD 2026 adalah TWK minimal 65, TIU minimal 80, dan TKP minimal 166. Ketiganya harus terpenuhi. Lolos angka itu belum otomatis lanjut SKB, karena masih ada pemeringkatan. Kebutuhan khusus punya aturan lain, misalnya cum laude dan penyandang disabilitas.",
    evidence: [SRC.passing, SRC.kepmen],
  },
  {
    id: "sanggah",
    kind: "ask",
    prompts: ["kapan masa sanggah", "jadwal sanggah cpns", "sanggah administrasi", "kalau dinyatakan tms"],
    answer:
      "Masa sanggah seleksi administrasi dijadwalkan 9–11 Januari 2027. Jawab sanggah sampai 13 Januari, lalu pengumuman pasca sanggah 14–16 Januari 2027. Sanggah untuk yang dinyatakan TMS dan yakin ada salah verifikasi, bukan untuk melengkapi dokumen yang dari awal tidak sesuai. Ajukan lewat akun SSCASN.",
    evidence: [SRC.jadwal, SRC.sscasn],
  },
  {
    id: "daftar",
    kind: "ask",
    prompts: [
      "kapan pendaftaran ditutup",
      "pendaftaran cpns diperpanjang",
      "batas akhir daftar sscasn",
      "pendaftaran sampai kapan",
    ],
    answer:
      "Pendaftaran CPNS 2026 diperpanjang sampai 27 Desember 2026. Perpanjangan itu tidak menggeser hasil seleksi administrasi, yang tetap dijadwalkan 5–8 Januari 2027. Daftar dan unggah dokumen hanya di sscasn.bkn.go.id.",
    evidence: [SRC.jadwal, SRC.bkn, SRC.sscasn],
  },
  {
    id: "hasil-admin",
    kind: "ask",
    prompts: [
      "kapan hasil seleksi administrasi",
      "pengumuman administrasi cpns",
      "hasil administrasi januari",
    ],
    answer:
      "Hasil seleksi administrasi dijadwalkan diumumkan 5–8 Januari 2027. Cek status di akun masing-masing pada sscasn.bkn.go.id, bukan dari pesan yang diteruskan.",
    evidence: [SRC.jadwal, SRC.sscasn],
  },
  {
    id: "jadwal-skd",
    kind: "ask",
    prompts: ["kapan skd", "jadwal skd cpns 2026", "pelaksanaan skd", "skd februari"],
    answer:
      "Pelaksanaan SKD dijadwalkan 2–21 Februari 2027. Pengumuman hasil SKD 1–7 Maret 2027. Sebelum itu ada pemetaan lokasi dan pengumuman peserta, waktu, serta tempat SKD.",
    evidence: [SRC.jadwal],
  },
  {
    id: "nilai-2024",
    kind: "ask",
    prompts: ["nilai skd 2024", "pakai nilai skd sebelumnya", "nilai skd lama masih berlaku"],
    answer:
      "Nilai SKD 2024 bisa dipakai pada seleksi 2026 jika syarat di KepmenPANRB 674/2026 terpenuhi, antara lain NIK yang sama, jenjang pendidikan yang sama, lulus administrasi 2026, dan memenuhi ambang batas 2026. Kalau memilih ikut SKD 2026, nilai yang dipakai adalah hasil 2026.",
    evidence: [SRC.kepmen, SRC.passing],
  },
  {
    id: "cek-hasil",
    kind: "ask",
    prompts: ["cara cek hasil administrasi", "cek kelulusan sscasn", "lihat status pendaftaran"],
    answer:
      "Masuk ke sscasn.bkn.go.id dengan akun sendiri, lalu buka resume pendaftaran. Jangan kirim NIK atau kata sandi ke orang yang mengaku bisa mengecekkan.",
    evidence: [SRC.sscasn, SRC.jadwal],
  },
  {
    id: "hoaks-bayar",
    kind: "cek",
    prompts: [
      "bayar supaya lolos",
      "bayar biar lolos administrasi",
      "orang dalam cpns",
      "jaminan lolos cpns",
      "transfer biaya administrasi",
    ],
    answer:
      "Ini pola penipuan yang berulang. Pendaftaran dan kelulusan CPNS tidak dibeli lewat transfer ke perorangan atau admin chat. Jangan kirim uang atau dokumen identitas. Cek status hanya di akun SSCASN.",
    evidence: [SRC.sscasn, SRC.bkn],
    verdict: "Kemungkinan hoaks/penipuan",
  },
  {
    id: "cek-perpanjang",
    kind: "cek",
    prompts: [
      "pendaftaran diperpanjang sampai 27 desember",
      "pendaftaran cpns diperpanjang",
      "batas pendaftaran 27 desember 2026",
      "pendaftaran ditutup 27 desember 2026",
    ],
    answer:
      "Kabar perpanjangan pendaftaran sampai 27 Desember 2026 sesuai pemberitaan yang mengutip surat penyesuaian jadwal BKN. Hasil administrasi tetap dijadwalkan 5–8 Januari 2027. Tetap pastikan di portal SSCASN.",
    evidence: [SRC.jadwal, SRC.sscasn],
    verdict: "Terverifikasi resmi",
  },
  {
    id: "cek-hasil-admin",
    kind: "cek",
    prompts: [
      "hasil seleksi administrasi 5-8 januari",
      "pengumuman administrasi 5 sampai 8 januari",
      "hasil administrasi januari 2027",
    ],
    answer:
      "Jadwal pengumuman hasil seleksi administrasi 5–8 Januari 2027 masih disebut berlaku setelah pendaftaran diperpanjang. Cek hasil di akun SSCASN masing-masing.",
    evidence: [SRC.jadwal, SRC.sscasn],
    verdict: "Terverifikasi resmi",
  },
  {
    id: "cek-passing",
    kind: "cek",
    prompts: ["passing grade skd cpns 2026 twk 65 tiu 80 tkp 166", "ambang batas skd cpns 2026 twk 65 tiu 80 tkp 166"],
    answer:
      "Sesuai KepmenPANRB 674/2026 untuk kebutuhan umum: TWK minimal 65, TIU minimal 80, TKP minimal 166. Kebutuhan khusus punya aturan lain, dan lolos angka ini belum otomatis lanjut SKB.",
    evidence: [SRC.passing, SRC.kepmen],
    verdict: "Terverifikasi resmi",
  },
];

const STOP = new Set([
  "yang", "dan", "atau", "untuk", "dari", "dengan", "pada", "ini", "itu", "ada", "apa", "apakah",
  "bagaimana", "kapan", "berapa", "saya", "aku", "kamu", "nya", "di", "ke", "ya", "dong", "sih",
  "the", "cpns", "2026", "2027", "soal", "tentang",
]);

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokensOf(text: string): string[] {
  return [...new Set(normalizeText(text).split(" ").filter((w) => w.length > 2 && !STOP.has(w)))];
}

export function similarity(a: string, b: string): number {
  const left = tokensOf(a);
  const right = new Set(tokensOf(b));
  if (!left.length || !right.size) {
    const na = normalizeText(a);
    const nb = normalizeText(b);
    if (!na || !nb) return 0;
    return na === nb || na.includes(nb) || nb.includes(na) ? 0.9 : 0;
  }
  const inter = left.filter((w) => right.has(w)).length;
  const union = new Set([...left, ...right]).size;
  const jaccard = inter / union;
  if (inter < 2) return jaccard;
  const coverage = inter / Math.min(left.length, right.size);
  return Math.max(jaccard, coverage * 0.92);
}

export function matchFaq(kind: "ask", text: string, threshold = 0.62): FaqEntry | null {
  let best: { entry: FaqEntry; score: number } | null = null;
  for (const entry of FAQ.filter((item) => item.kind === kind)) {
    for (const prompt of entry.prompts) {
      const score = similarity(text, prompt);
      if (!best || score > best.score) best = { entry, score };
    }
  }
  if (!best || best.score < threshold) return null;
  return best.entry;
}

/** FAQ untuk Cek Hoaks: kemiripan kata tidak cukup, isi klaim harus benar-benar termuat. */
export function matchCheckFaq(claim: string): FaqEntry | null {
  const entries = FAQ.filter((item) => item.kind === "cek");
  if (isScam(claim)) return entries.find((item) => item.verdict === "Kemungkinan hoaks/penipuan") ?? null;
  if (!canVerify(claim)) return null;
  return (
    entries.find(
      (item) =>
        item.verdict === "Terverifikasi resmi" &&
        supportsClaim(claim, { title: "", excerpt: [...item.prompts, item.answer].join(". ") }),
    ) ?? null
  );
}

export function faqAsk(entry: FaqEntry): AskResult {
  return {
    answer: entry.answer,
    evidence: entry.evidence,
    mode: "contoh",
    cached: true,
    estimatedUsd: 0,
    usedLlm: false,
    reused: "faq",
  };
}

export function faqCheck(entry: FaqEntry): CheckResult {
  return {
    verdict: entry.verdict ?? "Belum terverifikasi",
    summary: entry.answer,
    reasons: ["Dibandingkan dengan arsip kabar yang sudah kami periksa."],
    evidence: entry.evidence,
    mode: "contoh",
    cached: true,
    estimatedUsd: 0,
    reused: "faq",
  };
}
