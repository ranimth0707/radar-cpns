import type { Metadata } from "next";
import { WarnArt } from "@/components/Art";
import { CheckForm } from "@/components/CheckForm";

export const metadata: Metadata = { title: "Cek hoaks CPNS | Bekal CPNS" };

export default function CekPage() {
  return (
    <div className="hero" data-color="kuning" data-art>
      <h1 className="intro">Cek hoaks CPNS</h1>
      <p className="lead intro">
        Isi pesan dibandingkan dengan pengumuman resmi dan berita. Kalau tanggal, angka, atau isinya tidak cocok,
        kami tidak akan bilang benar.
      </p>
      <CheckForm />
      <WarnArt />
    </div>
  );
}
