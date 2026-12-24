"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { InviteFriends } from "@/components/InviteFriends";

export default function MasukPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => setUser(d.user ?? null)).catch(() => undefined);
  }, []);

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
    // Muat ulang penuh supaya nama di kepala halaman ikut hilang.
    window.location.assign("/");
  }

  if (user) {
    return (
      <div className="narrow">
        <h1>Halo, {user.name}</h1>
        <p className="lead">Kamu masuk dengan {user.email}.</p>
        <div className="actions" style={{ marginTop: 24 }}>
          <Link className="btn" href="/latihan">Lanjut latihan</Link>
          <button className="btn btn-line" onClick={logout}>Keluar</button>
        </div>
        <InviteFriends />
      </div>
    );
  }

  return (
    <div className="narrow">
      <h1>Masuk</h1>
      <form className="form stack" onSubmit={submit}>
        <div>
          <label htmlFor="email">Email</label>
          <input id="email" className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="sandi">Kata sandi</label>
          <input id="sandi" className="field" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <div className="actions">
          <button className="btn" disabled={loading}>{loading ? "Memeriksa…" : "Masuk"}</button>
          <Link className="link" href="/daftar">Belum punya akun</Link>
        </div>
        {error ? <p className="error" role="alert">{error}</p> : null}
      </form>
    </div>
  );
}
