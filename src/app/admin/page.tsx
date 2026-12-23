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
  answerCacheCount: number;
  events: { kind: string; count: number }[];
  recentAccounts: { email: string; name: string; createdAt: string }[];
  credits: {
    spentTodayUsd: number;
    spentTotalUsd: number;
    remainingTodayUsd: number;
    remainingCreditUsd: number;
    liveBalanceUsd: number | null;
    blockedReason: string | null;
    settings: { killSwitch: boolean; dailyBudgetUsd: number; creditBudgetUsd: number };
  };
};

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");
  const [budget, setBudget] = useState("0.60");

  async function loadStats() {
    const statsRes = await fetch("/api/admin/stats");
    const statsData = await statsRes.json();
    if (!statsRes.ok) throw new Error(statsData.error || "Gagal memuat");
    setStats(statsData);
    setBudget(String(statsData.credits.settings.dailyBudgetUsd));
  }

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
    try {
      await loadStats();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat");
    }
  }

  async function saveCredits(killSwitch: boolean) {
    setError("");
    const res = await fetch("/api/admin/credits", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ killSwitch, dailyBudgetUsd: Number(budget) }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal menyimpan");
      return;
    }
    await loadStats();
  }

  if (!stats) {
    return (
      <div>
        <h1 style={{ fontSize: 28 }}>Statistik pengelola</h1>
        <p className="muted">Halaman ini untuk melihat akun terdaftar, pengunjung unik, dan sisa kredit. Bukan untuk publik.</p>
        <form className="card" onSubmit={login} style={{ display: "grid", gap: 10 }}>
          <input className="field" type="password" placeholder="Password admin" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="btn">Buka statistik</button>
          {error ? <p style={{ color: "#b42318" }}>{error}</p> : null}
        </form>
      </div>
    );
  }

  const credits = stats.credits;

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
        <h2 style={{ fontSize: 18, marginTop: 0 }}>Kredit Mindcase</h2>
        <p>Terpakai hari ini: ${credits.spentTodayUsd.toFixed(4)}</p>
        <p>Sisa batas hari ini: ${credits.remainingTodayUsd.toFixed(4)} dari ${credits.settings.dailyBudgetUsd.toFixed(2)}</p>
        <p>Terpakai total tercatat: ${credits.spentTotalUsd.toFixed(4)}</p>
        <p>Sisa dari anggaran ${credits.settings.creditBudgetUsd.toFixed(0)}: ${credits.remainingCreditUsd.toFixed(4)}</p>
        <p>Saldo langsung Mindcase: {credits.liveBalanceUsd === null ? "belum terbaca" : `$${credits.liveBalanceUsd.toFixed(4)}`}</p>
        <p>Status: {credits.settings.killSwitch ? "pencarian baru dimatikan" : credits.blockedReason ? `dijeda (${credits.blockedReason})` : "pencarian baru boleh jalan"}</p>
        <p>Cache jawaban: {stats.answerCacheCount} · cache hit API: {stats.cacheHits}</p>
        <label className="muted" style={{ display: "block", marginTop: 8 }}>
          Batas belanja harian (USD)
          <input className="field" value={budget} onChange={(e) => setBudget(e.target.value)} />
        </label>
        <button className="btn" style={{ width: "100%", marginTop: 8 }} onClick={() => saveCredits(credits.settings.killSwitch)}>
          Simpan batas harian
        </button>
        <button
          className="btn btn-ghost"
          style={{ width: "100%", marginTop: 8 }}
          onClick={() => saveCredits(!credits.settings.killSwitch)}
        >
          {credits.settings.killSwitch ? "Nyalakan lagi pencarian Mindcase" : "Matikan pencarian Mindcase"}
        </button>
        {error ? <p style={{ color: "#b42318" }}>{error}</p> : null}
      </div>

      <div className="card" style={{ marginTop: 10 }}>
        <p>Mindcase: {stats.mindcaseLive ? "kunci terpasang" : "mode contoh"}</p>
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
