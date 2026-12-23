export type Choice = { id: string; text: string; score: number };

export type Question = {
  id: string;
  section: "TWK" | "TIU" | "TKP";
  sample: boolean;
  prompt: string;
  choices: Choice[];
  explain: string;
};

function q(
  id: string,
  section: Question["section"],
  sample: boolean,
  prompt: string,
  choices: [string, number][],
  explain: string,
): Question {
  return {
    id,
    section,
    sample,
    prompt,
    choices: choices.map(([text, score], i) => ({ id: `${id}-${i}`, text, score })),
    explain,
  };
}

export const QUESTIONS: Question[] = [
  q("twk1", "TWK", true, "Sila yang menekankan kemanusiaan yang adil dan beradab paling dekat dengan sikap...", [
    ["Mengutamakan kelompok sendiri saat antre layanan publik", 0],
    ["Memperlakukan setiap pelamar dengan aturan yang sama", 5],
    ["Menunda bantuan sampai ada imbalan", 0],
    ["Menyebar data pribadi orang lain tanpa izin", 0],
  ], "Kemanusiaan yang adil berarti orang diperlakukan setara, tanpa pilih kasih."),
  q("twk2", "TWK", true, "UUD 1945 menempatkan kedaulatan berada di tangan...", [
    ["Presiden", 0],
    ["MPR saja", 0],
    ["Rakyat", 5],
    ["Partai pemenang pemilu", 0],
  ], "Pasal 1 ayat (2) UUD 1945: kedaulatan berada di tangan rakyat."),
  q("twk3", "TWK", true, "Bhinneka Tunggal Ika paling tepat diartikan sebagai...", [
    ["Semua daerah harus punya budaya yang sama", 0],
    ["Berbeda-beda, tetapi tetap satu", 5],
    ["Hanya satu bahasa yang boleh dipakai", 0],
    ["Persaingan antar suku", 0],
  ], "Semboyan itu menjaga persatuan tanpa menghapus perbedaan."),
  q("twk4", "TWK", false, "Fungsi utama Pancasila sebagai dasar negara adalah...", [
    ["Mengganti semua peraturan daerah", 0],
    ["Menjadi sumber nilai bagi penyelenggaraan negara", 5],
    ["Mengatur harga kebutuhan pokok", 0],
    ["Menentukan jadwal pemilu", 0],
  ], "Pancasila jadi dasar nilai, sementara aturan teknis ada di peraturan perundang-undangan."),
  q("twk5", "TWK", false, "Ancaman terhadap keutuhan NKRI yang bersifat nonmiliter contohnya...", [
    ["Latihan gabungan TNI", 0],
    ["Penyebaran hoaks yang memecah warga", 5],
    ["Upacara bendera di sekolah", 0],
    ["Pembangunan jalan desa", 0],
  ], "Hoaks yang memecah belah termasuk ancaman nonmiliter terhadap persatuan."),
  q("twk6", "TWK", false, "Lembaga yang berwenang mengubah UUD 1945 adalah...", [
    ["DPR", 0],
    ["MPR", 5],
    ["MA", 0],
    ["KPU", 0],
  ], "Perubahan UUD 1945 dilakukan oleh MPR."),
  q("twk7", "TWK", false, "Sikap bela negara bagi calon ASN paling dekat dengan...", [
    ["Menjaga rahasia jabatan dan melayani sesuai aturan", 5],
    ["Membocorkan soal ujian ke teman", 0],
    ["Menerima titipan agar pelamar tertentu lolos", 0],
    ["Menghindari tugas karena belum diangkat", 0],
  ], "Bela negara juga berarti menjaga amanah dan aturan, bukan hanya urusan senjata."),
  q("twk8", "TWK", false, "Otonomi daerah dimaksudkan agar...", [
    ["Daerah lepas dari NKRI", 0],
    ["Pemerintah daerah mengatur urusan tertentu sesuai kewenangan", 5],
    ["Pajak pusat dihapus seluruhnya", 0],
    ["Setiap desa punya mata uang sendiri", 0],
  ], "Otonomi memberi kewenangan, tetapi tetap dalam kerangka NKRI."),

  q("tiu1", "TIU", true, "Jika semua peserta yang lulus administrasi boleh ikut SKD, dan Raka lulus administrasi, maka...", [
    ["Raka pasti lolos SKD", 0],
    ["Raka boleh mengikuti SKD", 5],
    ["Raka tidak perlu ikut SKD", 0],
    ["Raka otomatis jadi ASN", 0],
  ], "Lulus administrasi membuka kesempatan ikut SKD, bukan menjamin kelulusan SKD."),
  q("tiu2", "TIU", true, "Deret: 3, 6, 12, 24, ... Angka berikutnya adalah...", [
    ["36", 0],
    ["42", 0],
    ["48", 5],
    ["30", 0],
  ], "Setiap suku dikali 2, jadi 24 × 2 = 48."),
  q("tiu3", "TIU", true, "BUKU : MEMBACA = PISAU : ...", [
    ["Dapur", 0],
    ["Memotong", 5],
    ["Tajam", 0],
    ["Logam", 0],
  ], "Hubungannya alat dan kegunaan utamanya."),
  q("tiu4", "TIU", false, "Sebuah antrean punya 18 orang. Dina di urutan ke-7 dari depan. Urutan Dina dari belakang adalah...", [
    ["11", 0],
    ["12", 5],
    ["13", 0],
    ["10", 0],
  ], "Dari belakang: 18 − 7 + 1 = 12."),
  q("tiu5", "TIU", false, "Jika 4 orang menyelesaikan berkas dalam 6 jam, dengan kecepatan sama, 8 orang menyelesaikan berkas yang sama dalam...", [
    ["12 jam", 0],
    ["6 jam", 0],
    ["3 jam", 5],
    ["2 jam", 0],
  ], "Orangnya dua kali lipat, waktunya jadi setengah: 3 jam."),
  q("tiu6", "TIU", false, "Semua pengumuman resmi punya tanggal. Catatan di grup tidak punya tanggal. Maka catatan itu...", [
    ["Pasti pengumuman resmi", 0],
    ["Belum bisa disebut pengumuman resmi", 5],
    ["Pasti hoaks", 0],
    ["Lebih sah dari portal SSCASN", 0],
  ], "Tidak punya tanggal tidak otomatis hoaks, tetapi juga belum memenuhi ciri pengumuman resmi."),
  q("tiu7", "TIU", false, "Harga fotokopi Rp250 per lembar. Jika Ani membayar Rp4.000, berapa lembar yang ia dapat?", [
    ["14", 0],
    ["15", 0],
    ["16", 5],
    ["18", 0],
  ], "4000 ÷ 250 = 16."),
  q("tiu8", "TIU", false, "Kata yang paling tidak sekelompok: apel, mangga, wortel, jeruk.", [
    ["Apel", 0],
    ["Mangga", 0],
    ["Wortel", 5],
    ["Jeruk", 0],
  ], "Wortel sayuran, yang lain buah."),

  q("tkp1", "TKP", true, "Teman mengirim pesan “bayar 1,5 juta biar berkas diloloskan”. Sikap terbaik...", [
    ["Transfer dulu, takut terlambat", 1],
    ["Diam saja dan tidak cerita ke siapa pun", 2],
    ["Tolak, simpan bukti, dan cek hanya lewat akun SSCASN", 5],
    ["Minta diskon supaya lebih murah", 1],
    ["Sebar nomor rekening itu ke grup lain", 3],
  ], "Jangan bayar. Simpan bukti dan laporkan lewat jalur resmi."),
  q("tkp2", "TKP", true, "Kamu belum paham satu syarat unggah dokumen. Yang paling tepat...", [
    ["Menebak sendiri lalu unggah apa adanya", 2],
    ["Membaca panduan resmi dan bertanya ke kanal instansi", 5],
    ["Menyalin berkas orang lain", 1],
    ["Menunda sampai hari terakhir tanpa persiapan", 2],
    ["Meminta orang dalam mengubah status", 1],
  ], "Panduan resmi lebih aman daripada tebakan atau jalan pintas."),
  q("tkp3", "TKP", true, "Nilai latihan TIU-mu masih di bawah 80. Sikap yang paling membantu...", [
    ["Berhenti latihan karena merasa tidak mampu", 1],
    ["Menyalahkan soal", 2],
    ["Mencatat jenis soal yang salah dan menjadwalkan latihan ulang", 5],
    ["Menghafal kunci tanpa memahami", 3],
    ["Menunggu bocoran", 1],
  ], "Perbaiki pola salah, jangan cari jalan pintas."),
  q("tkp4", "TKP", false, "Rekan kerja menitipkan berkas agar kamu bantu unggah memakai akunnya. Kamu...", [
    ["Membantu karena kasihan", 2],
    ["Menolak dan menyarankan ia unggah sendiri sesuai panduan", 5],
    ["Meminta imbalan", 1],
    ["Menyimpan kata sandinya", 1],
    ["Mengunggah lalu menghapus riwayat", 2],
  ], "Akun SSCASN bersifat pribadi. Membantu boleh sebatas mengarahkan, bukan memakai akun orang."),
  q("tkp5", "TKP", false, "Pengumuman di media sosial berbeda dengan yang kamu lihat di portal. Kamu...", [
    ["Langsung percaya yang lebih viral", 1],
    ["Membandingkan dengan portal resmi dan menyimpan tautannya", 5],
    ["Menyebar keduanya biar orang menilai sendiri", 2],
    ["Mengabaikan semua pengumuman", 2],
    ["Marah di kolom komentar", 2],
  ], "Sumber yang bisa dicek ulang lebih penting daripada yang ramai."),
  q("tkp6", "TKP", false, "Kamu diminta lembur belajar, padahal besok ada urusan keluarga yang sudah dijanjikan. Kamu...", [
    ["Membatalkan janji tanpa kabar", 2],
    ["Mengatur ulang jadwal belajar dan menepati janji keluarga", 5],
    ["Belajar sambil tidak fokus di acara keluarga", 3],
    ["Menyalahkan keluarga", 1],
    ["Tidak belajar sama sekali minggu itu", 2],
  ], "Komitmen dijaga, belajar tetap diatur."),
  q("tkp7", "TKP", false, "Ada peserta lain menyalin jawabanmu saat simulasi. Kamu...", [
    ["Membiarkan karena itu urusan dia", 3],
    ["Menegur pelan dan menjaga jarak saat ujian berikutnya", 5],
    ["Ikut menyalin balik", 1],
    ["Menyebar namanya di grup", 2],
    ["Memberi contekan supaya adil", 1],
  ], "Jaga integritas tanpa mempermalukan orang di depan umum."),
  q("tkp8", "TKP", false, "Hasil administrasi belum keluar, tetapi banyak rumor di Telegram. Kamu...", [
    ["Membaca semua rumor sampai cemas", 2],
    ["Menunggu kanal resmi dan menyiapkan dokumen sanggah bila perlu", 5],
    ["Menghubungi nomor tak dikenal yang mengaku panitia", 1],
    ["Berhenti memantau sama sekali", 2],
    ["Membayar jasa “percepat pengumuman”", 1],
  ], "Siapkan langkah resmi, jangan kejar rumor."),
];

export function questionsFor(mode: "sample" | "full"): Question[] {
  return mode === "sample" ? QUESTIONS.filter((item) => item.sample) : QUESTIONS;
}

export function publicQuestion(question: Question) {
  return {
    id: question.id,
    section: question.section,
    prompt: question.prompt,
    choices: question.choices.map((c) => ({ id: c.id, text: c.text })),
  };
}
