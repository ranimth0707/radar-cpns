export type Stage = {
  id: string;
  title: string;
  start: string;
  end: string;
  note: string;
};

export const TIMELINE_SOURCES = [
  {
    title: "Suara.com, 22 Des 2026: jadwal setelah pendaftaran diperpanjang",
    url: "https://www.suara.com/lifestyle/2026/12/22/134244/pendaftaran-cpns-diperpanjang-hasil-seleksi-administrasi-jadinya-diumumkan-kapan",
  },
  {
    title: "CNBC Indonesia: jadwal lengkap seleksi CPNS 2026",
    url: "https://www.cnbcindonesia.com/news/20261127160017-4-789125/pendaftaran-tutup-21-desember-ini-jadwal-lengkap-seleksi-cpns-2026",
  },
  {
    title: "Portal resmi SSCASN",
    url: "https://sscasn.bkn.go.id/",
  },
];

export const STAGES: Stage[] = [
  {
    id: "daftar",
    title: "Pendaftaran SSCASN",
    start: "2026-11-27",
    end: "2026-12-27",
    note: "Diperpanjang sampai 27 Desember 2026. Cek status di akun SSCASN, bukan di chat.",
  },
  {
    id: "admin",
    title: "Pengumuman seleksi administrasi",
    start: "2027-01-05",
    end: "2027-01-08",
    note: "Hasil dicek di sscasn.bkn.go.id pakai akun masing-masing.",
  },
  {
    id: "sanggah",
    title: "Masa sanggah",
    start: "2027-01-09",
    end: "2027-01-11",
    note: "Sanggah hanya untuk yang dinyatakan TMS. Jawab sanggah sampai 13 Januari.",
  },
  {
    id: "pasca",
    title: "Pengumuman pasca sanggah",
    start: "2027-01-14",
    end: "2027-01-16",
    note: "Setelah ini baru pemetaan lokasi dan jadwal SKD.",
  },
  {
    id: "skd",
    title: "Pelaksanaan SKD",
    start: "2027-02-02",
    end: "2027-02-21",
    note: "TWK, TIU, dan TKP. Passing grade umum: 65, 80, dan 166.",
  },
  {
    id: "hasil-skd",
    title: "Pengumuman hasil SKD",
    start: "2027-03-01",
    end: "2027-03-07",
    note: "Lolos passing grade belum otomatis lanjut SKB. Masih ada peringkat.",
  },
  {
    id: "skb",
    title: "Pelaksanaan SKB",
    start: "2027-03-30",
    end: "2027-04-06",
    note: "SKB CAT. Sebagian instansi menambah tes non-CAT.",
  },
];

export const PASSING = { twk: 65, tiu: 80, tkp: 166 };

export function stageStatus(stage: Stage, now = new Date()): "selesai" | "berjalan" | "nanti" {
  const start = new Date(`${stage.start}T00:00:00+07:00`);
  const end = new Date(`${stage.end}T23:59:59+07:00`);
  if (now > end) return "selesai";
  if (now >= start) return "berjalan";
  return "nanti";
}

export function nextStage(now = new Date()): Stage | null {
  return STAGES.find((stage) => stageStatus(stage, now) !== "selesai") ?? null;
}
