# Radar CPNS

Alat bantu independen untuk pelamar CPNS: cek hoaks, tanya aturan dengan sumber, dan latihan SKD.

**Bukan situs resmi BKN/SSCASN.**

## Jalan lokal

```bash
npm install
npm run dev
```

Tanpa `MINDCASE_API_KEY`, aplikasi memakai data contoh. Kunci Mindcase hanya dibaca di server.

Variabel yang dipakai:

- `MINDCASE_API_KEY` — wajib untuk pencarian langsung
- `OPENAI_API_KEY` atau `XAI_API_KEY` — opsional, untuk merangkum jawaban
- `ADMIN_STATS_PASSWORD` — password halaman `/admin`
- `DATABASE_URL` — diisi otomatis saat aplikasi dipublikasikan

## Fitur

- Cek pesan atau tautan CPNS, dengan vonis dan tautan sumber
- Tanya jawab yang mencari sumber langsung
- Latihan SKD: paket contoh gratis, paket lengkap setelah daftar akun. Latihan tidak memanggil Mindcase.
- Kartu hasil yang bisa diunduh dan dibagikan
- Kuota harian cek dan tanya, cache jawaban, FAQ, batas belanja harian, dan saklar admin supaya kredit Mindcase tidak cepat habis
