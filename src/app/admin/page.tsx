"use client";

import { useState } from "react";
import { QuestionReview } from "@/components/QuestionReview";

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
      <div className="narrow">
        <h1>Pengelola</h1>
        <form className="form" onSubmit={login}>
          <label htmlFor="admin">Password admin</label>
          <input id="admin" className="field" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <div className="actions"><button className="btn">Buka statistik</button></div>
          {error ? <p className="error" role="alert">{error}</p> : null}
        </form>
      </div>
    );
  }

  const credits = stats.credits;
  const table = (rows: [string, string | number][]) => (
    <table className="table">
      <tbody>
        {rows.map(([label, value]) => <tr key={label}><th scope="row">{label}</th><td>{value}</td></tr>)}
      </tbody>
    </table>
  );

  return (
    <div className="narrow">
      <h1>Pengelola</h1>
      <section className="block">
        <h2>Pengunjung</h2>
        {table([
          ["Akun terdaftar", stats.registeredAccounts],
          ["Pengunjung unik", stats.uniqueVisitors],
          ["Aktif 24 jam", stats.activeVisitors1d],
          ["Aktif 7 hari", stats.activeVisitors7d],
        ])}
      </section>

      <section className="block">
        <h2>Kredit Mindcase</h2>
        {table([
          ["Status", credits.settings.killSwitch ? "Dimatikan" : credits.blockedReason ? `Dijeda (${credits.blockedReason})` : "Boleh jalan"],
          ["Kunci Mindcase", stats.mindcaseLive ? "Terpasang" : "Belum ada"],
          ["Perangkum AI", stats.llmReady ? "Kunci terpasang" : "Belum ada"],
          ["Terpakai hari ini", `$${credits.spentTodayUsd.toFixed(4)}`],
          ["Sisa batas hari ini", `$${credits.remainingTodayUsd.toFixed(4)}`],
          ["Terpakai total", `$${credits.spentTotalUsd.toFixed(4)}`],
          [`Sisa dari anggaran $${credits.settings.creditBudgetUsd.toFixed(0)}`, `$${credits.remainingCreditUsd.toFixed(4)}`],
          ["Saldo di Mindcase", credits.liveBalanceUsd === null ? "Belum terbaca" : `$${credits.liveBalanceUsd.toFixed(4)}`],
          ["Jawaban tersimpan", stats.answerCacheCount],
          ["Pencarian yang dihemat", stats.cacheHits],
        ])}
        <div className="form">
          <label htmlFor="batas">Batas belanja harian (USD)</label>
          <input id="batas" className="field" inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value)} />
          <div className="actions">
            <button className="btn" onClick={() => saveCredits(credits.settings.killSwitch)}>Simpan batas</button>
            <button className="btn btn-line" onClick={() => saveCredits(!credits.settings.killSwitch)}>
              {credits.settings.killSwitch ? "Nyalakan pencarian" : "Matikan pencarian"}
            </button>
          </div>
          {error ? <p className="error" role="alert">{error}</p> : null}
        </div>
      </section>

      <QuestionReview />

      <section className="block">
        <h2>Kejadian</h2>
        {table(stats.events.map((event) => [event.kind, event.count]))}
      </section>
      <section className="block">
        <h2>Akun terbaru</h2>
        <ul className="rows">
          {stats.recentAccounts.map((account) => (
            <li key={account.email}><h3>{account.name}</h3><p className="small muted">{account.email}</p></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
