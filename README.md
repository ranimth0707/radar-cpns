# Radar CPNS

Alat bantu independen untuk pelamar CPNS: cek hoaks, tanya aturan dengan sumber, dan latihan SKD.

**Bukan situs resmi BKN/SSCASN.**

Radar CPNS dibuat supaya pelamar bisa mengecek kabar yang beredar, bertanya soal aturan dengan tautan sumber, dan latihan soal SKD tanpa harus percaya begitu saja. Setiap jawaban menampilkan tautan sumber aslinya.

## Fitur

- **Cek Hoaks / Radar Info.** Tempel pesan atau tautan. Hasilnya berupa vonis (`Terverifikasi resmi`, `Belum terverifikasi`, atau `Kemungkinan hoaks/penipuan`) plus tautan bukti.
- **Tanya AI CPNS.** Tanya soal dokumen, sanggah, passing grade, atau pengumuman instansi. Jawaban memakai sumber yang dicari lewat Mindcase, atau FAQ dan cache kalau pertanyaannya sudah pernah dijawab.
- **Latihan SKD.** Paket contoh gratis tanpa akun. Paket lengkap terbuka setelah daftar akun gratis. Latihan memakai bank soal lokal dan **tidak memanggil Mindcase**.
- Kartu hasil yang bisa diunduh dan dibagikan.
- Kuota harian, cache jawaban, FAQ, batas belanja harian, dan saklar admin supaya kredit Mindcase tidak cepat habis.

## Kebutuhan

- Node.js 20 atau lebih baru
- npm

Tidak perlu memasang PostgreSQL untuk jalan lokal. Tanpa `DATABASE_URL`, aplikasi memakai database lokal di folder `.pglite`.

## Jalan lokal

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

Untuk mode produksi lokal:

```bash
npm run build
npm start
```

Tanpa `MINDCASE_API_KEY`, Cek Hoaks dan Tanya AI tetap jalan memakai data contoh. Kunci API hanya dibaca di server dan tidak dikirim ke browser.

## Variabel lingkungan

Buat file `.env.local` di root proyek. File ini sudah diabaikan Git. Jangan commit `.env`, `.env.local`, atau nilai kuncinya.

```bash
MINDCASE_API_KEY=
OPENAI_API_KEY=
ADMIN_STATS_PASSWORD=
```

| Variabel | Wajib? | Fungsi |
| --- | --- | --- |
| `MINDCASE_API_KEY` | Tidak untuk mode contoh. Ya kalau mau pencarian langsung. | Kunci Mindcase. Hanya dipakai di server untuk cek hoaks, tanya jawab, dan umpan pengumuman. |
| `OPENAI_API_KEY` | Opsional | Merangkum jawaban Tanya AI. Kalau kosong, aplikasi memakai ringkasan dari sumber tanpa model bahasa. |
| `ADMIN_STATS_PASSWORD` | Ya, kalau mau membuka `/admin` | Password halaman statistik admin. |
| `DATABASE_URL` | Tidak untuk lokal | Kalau diisi, aplikasi memakai PostgreSQL. Kalau kosong, memakai `.pglite`. |
| `XAI_API_KEY` | Opsional | Alternatif perangkum jawaban kalau `OPENAI_API_KEY` tidak diisi. |
| `OPENAI_BASE_URL` | Opsional | Alamat API kompatibel OpenAI. Bawaan: `https://api.openai.com/v1`. |
| `OPENAI_MODEL` | Opsional | Model perangkum. Bawaan: `gpt-4o-mini`. |

Setelah mengubah `.env.local`, hentikan lalu jalankan ulang `npm run dev`.

## Halaman

- `/` beranda, hitung mundur, dan pengumuman terbaru
- `/cek` cek hoaks
- `/tanya` tanya jawab bersumber
- `/latihan` latihan SKD
- `/daftar` dan `/masuk` akun gratis
- `/tentang` metode dan batasan
- `/admin` statistik, sisa kredit, batas belanja, dan saklar darurat

## Perlindungan kredit Mindcase

Semua fitur gratis untuk pengguna. Tidak ada paywall.

- Latihan SKD tidak memakai Mindcase.
- Pertanyaan umum dijawab dari FAQ atau cache sebelum memanggil Mindcase.
- Pengunjung tanpa akun: 3 cek atau tanya per hari. Akun yang sudah masuk: 12 per hari.
- Batas belanja harian bawaan: US$0,60. Batas total bawaan: US$20.
- Di `/admin`, saklar darurat memaksa jawaban dari cache atau FAQ.

## Catatan

- Jangan unggah atau simpan dokumen identitas. File teks di halaman cek dibaca di browser.
- Passing grade latihan mengikuti KepmenPANRB 674/2026: TWK ≥ 65, TIU ≥ 80, TKP ≥ 166.
- Ini alat bantu, bukan pengganti pengumuman resmi di [sscasn.bkn.go.id](https://sscasn.bkn.go.id), [bkn.go.id](https://bkn.go.id), atau [menpan.go.id](https://menpan.go.id).
