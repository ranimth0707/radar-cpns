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
      body: JSON.stringify({ name, email, password, website, ref: new URLSearchParams(window.location.search).get("ref") ?? undefined }),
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
    <div className="narrow">
      <h1>Daftar akun</h1>
      <p className="lead">Gratis. Membuka paket latihan lengkap dan 12 cek per hari.</p>
      <form className="form stack" onSubmit={submit}>
        <div>
          <label htmlFor="nama">Nama panggilan</label>
          <input id="nama" className="field" autoComplete="nickname" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label htmlFor="email">Email</label>
          <input id="email" className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="sandi">Kata sandi, minimal 8 karakter</label>
          <input id="sandi" className="field" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <input className="sr" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} aria-hidden />
        <div className="actions">
          <button className="btn" disabled={loading}>{loading ? "Membuat akun…" : "Buat akun"}</button>
          <Link className="link" href="/masuk">Sudah punya akun</Link>
        </div>
        {error ? <p className="error" role="alert">{error}</p> : null}
      </form>
    </div>
  );
}
