"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function MasukPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "Gagal masuk");
      return;
    }
    router.push("/latihan");
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
    setEmail("");
  }

  return (
    <div>
      <h1 style={{ fontSize: 28 }}>Masuk</h1>
      <form className="card" onSubmit={submit} style={{ display: "grid", gap: 10 }}>
        <input className="field" placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="field" placeholder="Kata sandi" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className="btn" disabled={loading}>{loading ? "Masuk..." : "Masuk"}</button>
        {error ? <p style={{ color: "#b42318", margin: 0 }}>{error}</p> : null}
      </form>
      <p className="muted">Belum punya akun? <Link href="/daftar">Daftar</Link></p>
      <button className="btn btn-ghost" onClick={logout}>Keluar dari akun</button>
    </div>
  );
}
