"use client";

import { useState } from "react";

type Stats = {
  registeredAccounts: number;
  uniqueVisitors: number;
  activeVisitors7d: number;
  activeVisitors1d: number;
  mindcaseUsd: number;
  cacheHits: number;
  mindcaseLive: boolean;
  llmReady: boolean;
  events: { kind: string; count: number }[];
  recentAccounts: { email: string; name: string; createdAt: string }[];
};

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal masuk");
      return;
    }
    const statsRes = await fetch("/api/admin/stats");
    const statsData = await statsRes.json();
    if (!statsRes.ok) {
      setError(statsData.error || "Gagal memuat");
      return;
    }
    setStats(statsData);
  }

  if (!stats) {
    return (
      <div>
        <h1 style={{ fontSize: 28 }}>Statistik pengelola</h1>
        <p className="muted">Halaman ini untuk melihat akun terdaftar dan pengunjung unik. Bukan untuk publik.</p>
        <form className="card" onSubmit={login} style={{ display: "grid", gap: 10 }}>
          <input className="field" type="password" placeholder="Password admin" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="btn">Buka statistik</button>
          {error ? <p style={{ color: "#b42318" }}>{error}</p> : null}
        </form>
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ fontSize: 28 }}>Statistik</h1>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {[
          ["Akun terdaftar", stats.registeredAccounts],
          ["Pengunjung unik", stats.uniqueVisitors],
          ["Aktif 24 jam", stats.activeVisitors1d],
          ["Aktif 7 hari", stats.activeVisitors7d],
        ].map(([label, value]) => (
          <div key={String(label)} className="card">
            <div className="muted" style={{ fontSize: 12 }}>{label}</div>
            <div style={{ fontSize: 28, fontWeight: 800 }}>{value}</div>
          </div>
        ))}
      </div>
      <div className="card" style={{ marginTop: 10 }}>
        <p>Mindcase: {stats.mindcaseLive ? "kunci terpasang" : "mode contoh"}</p>
        <p>Perkiraan biaya Mindcase tercatat: ${stats.mindcaseUsd.toFixed(4)}</p>
        <p>Cache hit: {stats.cacheHits}</p>
        <p>Perangkum AI: {stats.llmReady ? "siap" : "belum, jawaban disusun dari cuplikan"}</p>
      </div>
      <div className="card" style={{ marginTop: 10 }}>
        <h2 style={{ fontSize: 18, marginTop: 0 }}>Kejadian</h2>
        {stats.events.map((event) => (
          <div key={event.kind} style={{ display: "flex", justifyContent: "space-between" }}>
            <span>{event.kind}</span>
            <strong>{event.count}</strong>
          </div>
        ))}
      </div>
      <div className="card" style={{ marginTop: 10 }}>
        <h2 style={{ fontSize: 18, marginTop: 0 }}>Akun terbaru</h2>
        {stats.recentAccounts.map((account) => (
          <div key={account.email} style={{ marginBottom: 8 }}>
            <strong>{account.name}</strong>
            <div className="muted" style={{ fontSize: 13 }}>{account.email}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
