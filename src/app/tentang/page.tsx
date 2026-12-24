import type { Metadata } from "next";

export const metadata: Metadata = { title: "Cara kami menilai | Bekal CPNS" };

export default function TentangPage() {
  return (
    <div className="narrow">
      <h1>Cara kami menilai</h1>
      <p className="lead">Bekal CPNS bukan BKN dan tidak punya jalur khusus. Kami hanya membandingkan isi pesan dengan sumber yang bisa kamu buka sendiri.</p>

      <section className="block">
        <h2>Arti tiap vonis</h2>
        <ul className="rows">
          <li><h3 style={{ color: "var(--ok)" }}>Terverifikasi resmi</h3><p>Seluruh isi klaim, termasuk tanggal dan angkanya, dimuat satu sumber resmi atau dua media berbeda. Kabar yang sering ditanyakan memakai arsip yang sudah kami periksa.</p></li>
          <li><h3 style={{ color: "var(--unsure)" }}>Belum terverifikasi</h3><p>Sumbernya kurang atau ada bagian yang tidak cocok. Ini bukan berarti hoaks, tetapi jangan disebar dulu.</p></li>
          <li><h3 style={{ color: "var(--bad)" }}>Kemungkinan hoaks/penipuan</h3><p>Pesan menjanjikan kelulusan, menawarkan orang dalam, atau meminta uang.</p></li>
        </ul>
      </section>

      <section className="block">
        <h2>Data kamu</h2>
        <ul className="reasons">
          <li>Kami tidak meminta NIK dan tidak menerima dokumen identitas.</li>
          <li>Teks yang kamu cek atau tanyakan dikirim ke server kami, dan bisa diteruskan ke layanan pencarian dan AI untuk dicarikan sumbernya. Hapus data pribadi sebelum menempel.</li>
          <li>Teks dan hasilnya disimpan di server, dan dipakai ulang sampai 7 hari untuk pertanyaan yang sama.</li>
        </ul>
      </section>

      <section className="block">
        <h2>Latihan dan akun</h2>
        <ul className="reasons">
          <li>Sebagian soal ditulis sendiri, sebagian disusun AI dari topik yang ramai dibahas di media sosial, lalu ditinjau pengelola sebelum terbit. Bukan soal asli CAT dan bukan bocoran.</li>
          <li>Akun gratis membuka paket lengkap dan menambah kuota cek harian dari 3 menjadi 12.</li>
          <li>Ajak teman: kalian berdua dapat 5 kredit setelah temanmu menyelesaikan satu latihan. Kredit dipakai saat kuota harian habis, dan tidak bisa diuangkan.</li>
        </ul>
      </section>
    </div>
  );
}
