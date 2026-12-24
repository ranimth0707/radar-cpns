import assert from "node:assert/strict";
import { test } from "node:test";
import { matchCheckFaq } from "../src/lib/faq.ts";
import { MOCK_KNOWLEDGE } from "../src/lib/mock.ts";
import type { Evidence, Verdict } from "../src/lib/types.ts";
import { decide } from "../src/lib/verdict.ts";

const OK = "Terverifikasi resmi";
const UNSURE = "Belum terverifikasi";
const SCAM = "Kemungkinan hoaks/penipuan";

// Urutan yang sama dengan aplikasi: FAQ dulu, lalu bukti.
function verdictOf(claim: string, evidence: Evidence[] = MOCK_KNOWLEDGE): Verdict {
  return matchCheckFaq(claim)?.verdict ?? decide(claim, evidence).verdict;
}

const cases: [string, Verdict][] = [
  // Lima klaim yang dulu diuji lewat aplikasi
  ["Pendaftaran CPNS 2026 dibatalkan oleh BKN", UNSURE],
  ["Passing grade SKD CPNS 2026 diturunkan menjadi TWK 30", UNSURE],
  ["Pendaftaran CPNS 2026 diperpanjang sampai Maret 2027", UNSURE],
  ["Pendaftaran CPNS gratis, tidak perlu bayar apa pun", UNSURE],
  ["Transfer 5 juta ke rekening ini, jaminan lolos CPNS", SCAM],
  // Contoh di halaman cek
  ["Pendaftaran CPNS 2026 diperpanjang sampai 27 Desember", OK],
  ["Bayar 2 juta ke admin biar lolos seleksi administrasi, ada orang dalam", SCAM],
  ["Hasil seleksi administrasi diumumkan 5-8 Januari 2027", OK],
  // Klaim benar, penulisan berbeda
  ["Katanya pendaftaran CPNS diperpanjang sampai 27 Des 2026", OK],
  ["Pendaftaran CPNS diperpanjang sampai 27/12/2026", OK],
  ["Pendaftaran CPNS 2026 ditutup 27 Desember 2026", OK],
  ["Hasil administrasi 5 s.d. 8 Januari 2027", OK],
  ["Passing grade SKD CPNS 2026: TWK 65, TIU 80, TKP 166", OK],
  // Tanggal, tahun, angka, atau topik tertukar
  ["Pendaftaran CPNS diperpanjang sampai 28 Desember", UNSURE],
  ["Pendaftaran CPNS diperpanjang sampai 27 Desember 2027", UNSURE],
  ["Pendaftaran CPNS 2025 diperpanjang sampai 27 Desember", UNSURE],
  ["Hasil seleksi administrasi diumumkan 27 Desember 2026", UNSURE],
  ["Masa sanggah 14-16 Januari 2027", UNSURE],
  ["Passing grade SKD: TWK 30, TIU 35, TKP 45", UNSURE],
  ["Passing grade SKD CPNS 2026: TWK 80, TIU 65, TKP 166", UNSURE],
  // Arah kalimat atau cakupan berubah
  ["Pendaftaran CPNS tidak diperpanjang sampai 27 Desember", UNSURE],
  ["Pendaftaran CPNS mulai 27 Desember 2026", UNSURE],
  ["Hasil seleksi administrasi Papua diumumkan 5-8 Januari 2027", UNSURE],
  ["Lolos passing grade otomatis lanjut SKB", UNSURE],
  // Tautan asing pada kabar yang benar
  ["Pendaftaran CPNS diperpanjang sampai 27 Desember, daftar di https://sscasn-bkn.com/login", UNSURE],
  ["Pendaftaran CPNS diperpanjang sampai 27 Desember bit.ly/cpns", UNSURE],
  // Penipuan versus penyangkalan
  ["Tidak perlu tes, cukup bayar 5 juta", SCAM],
  ["Tidak perlu ragu transfer sekarang", SCAM],
  ["Gratis tanpa bayar, lolos lewat orang dalam", SCAM],
  ["Dijamin lulus CPNS", SCAM],
  ["Jangan transfer ke siapa pun", UNSURE],
  ["Gaji CPNS dibayar tiap awal bulan", UNSURE],
  // Tidak ada isi yang bisa dicek
  ["https://sscasn.bkn.go.id/", UNSURE],
  ["CPNS 2026", UNSURE],
];

for (const [claim, expected] of cases) {
  test(`${expected}: ${claim}`, () => assert.equal(verdictOf(claim), expected));
}

const source = (kind: Evidence["kind"], name: string): Evidence => ({
  title: "Jadwal seleksi",
  url: "https://example.com",
  source: name,
  excerpt: "Pelaksanaan SKB dimulai 30 Maret 2027.",
  kind,
});
const claim = "Pelaksanaan SKB dimulai 30 Maret 2027";

test("satu sumber resmi cukup, satu media belum, dua media berbeda cukup", () => {
  assert.equal(decide(claim, [source("resmi", "BKN")]).verdict, OK);
  assert.equal(decide(claim, [source("berita", "Kompas")]).verdict, UNSURE);
  assert.equal(decide(claim, [source("berita", "Kompas"), source("berita", "Kompas")]).verdict, UNSURE);
  assert.equal(decide(claim, [source("berita", "Kompas"), source("berita", "Detik")]).verdict, OK);
  assert.equal(decide(claim, [source("lain", "Blog"), source("lain", "Forum")]).verdict, UNSURE);
  assert.equal(decide(claim, []).verdict, UNSURE);
});

// Potongan asli dari situs instansi, Desember 2026
const kemenag: Evidence = {
  title: "PORTAL CASN - Kementerian Agama",
  url: "https://casn.kemenag.go.id/",
  source: "casn.kemenag.go.id",
  kind: "resmi",
  excerpt:
    "### Seleksi Administrasi\n\n   27 November 2026 s.d 04 Januari 2027\n\n   Verifikasi dokumen.\n\n   Akan Datang\n4. 04\n\n   ### Pengumuman Hasil Seleksi Administrasi\n\n   05 s.d. 08 Januari 2027\n\n   Akan Datang\n5. 05\n\n   ### Masa Sanggah\n\n   09 s.d. 11 Januari 2027\n\n   Pelamar mengajukan sanggahan.",
};
const kemlu: Evidence = {
  title: "e-CASN - Kementerian Luar Negeri RI",
  url: "https://e-casn.kemlu.go.id/pages/tahapan",
  source: "e-casn.kemlu.go.id",
  kind: "resmi",
  excerpt:
    "* #### 27 November 2026 - 21 Desember 2026\n\n  #### Pendaftaran Seleksi\n* #### 5 Januari 2027 - 8 Januari 2027\n\n  #### Pengumuman Hasil Seleksi Administrasi\n* #### 9 Januari 2027 - 11 Januari 2027\n\n  #### Masa Sanggah",
};

for (const site of [kemenag, kemlu]) {
  test(`jadwal bertingkat dibaca benar: ${site.source}`, () => {
    assert.equal(decide("Masa sanggah CPNS 2026 tanggal 9-11 Januari 2027", [site]).verdict, OK);
    assert.equal(decide("Masa sanggah CPNS 2026 tanggal 5-8 Januari 2027", [site]).verdict, UNSURE);
    assert.equal(decide("Hasil seleksi administrasi 9-11 Januari 2027", [site]).verdict, UNSURE);
  });
}

test("tanggal penutupan lama tidak dicap resmi walau masih ada di situs instansi", () => {
  assert.equal(decide("Pendaftaran CPNS 2026 sampai 21 Desember 2026", [kemlu]).verdict, UNSURE);
});
