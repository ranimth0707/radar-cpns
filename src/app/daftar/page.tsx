"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DaftarPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, email, password, website }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "Gagal daftar");
      return;
    }
    router.push("/latihan");
  }

  return (
    <div>
      <h1 style={{ fontSize: 28 }}>Daftar akun</h1>
      <p className="muted">Gratis. Dipakai buat buka paket latihan lengkap dan menyimpan progres di akunmu. Tidak ada biaya, tidak ada hadiah kalau daftar.</p>
      <form className="card" onSubmit={submit} style={{ display: "grid", gap: 10 }}>
        <input className="field" placeholder="Nama panggilan" value={name} onChange={(e) => setName(e.target.value)} />
        <input className="field" placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="field" placeholder="Kata sandi, minimal 8 karakter" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} style={{ position: "absolute", left: -9999 }} aria-hidden />
        <button className="btn" disabled={loading}>{loading ? "Menyimpan..." : "Buat akun"}</button>
        {error ? <p style={{ color: "#b42318", margin: 0 }}>{error}</p> : null}
      </form>
      <p className="muted">Sudah punya akun? <Link href="/masuk">Masuk</Link></p>
    </div>
  );
}
