"use client";

import { useEffect, useState } from "react";
import { EvidenceList } from "@/components/EvidenceList";
import type { CheckResult } from "@/lib/types";

const EXAMPLES = [
  "Pendaftaran CPNS 2026 diperpanjang sampai 27 Desember",
  "Bayar 2 juta ke admin biar lolos seleksi administrasi, ada orang dalam",
  "Hasil seleksi administrasi diumumkan 5-8 Januari 2027",
];

export default function CekPage() {
  const [claim, setClaim] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<CheckResult | null>(null);
  const [quota, setQuota] = useState("");

  useEffect(() => {
    fetch("/api/quota")
      .then((r) => r.json())
      .then((d) => setQuota(`Sisa cek hari ini: ${d.cek.remaining} dari ${d.cek.limit}. FAQ yang mirip tidak mengurangi kuota.`))
      .catch(() => undefined);
  }, []);

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 400_000) {
      setError("Berkas terlalu besar. Tempel teksnya saja.");
      return;
    }
    const text = await file.text();
    setClaim(text.slice(0, 4000));
    setError("");
  }

  async function submit() {
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/cek", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ claim }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengecek");
      setResult(data);
      if (typeof data.quotaRemaining === "number") {
        setQuota(`Sisa cek hari ini: ${data.quotaRemaining} dari ${data.quotaLimit}. FAQ yang mirip tidak mengurangi kuota.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengecek");
    } finally {
      setLoading(false);
    }
  }

  const tone =
    result?.verdict === "Terverifikasi resmi"
      ? "#0f6e62"
      : result?.verdict === "Kemungkinan hoaks/penipuan"
        ? "#b42318"
        : "#9a6700";

  return (
    <div>
      <h1 style={{ fontSize: 28, marginBottom: 8 }}>Cek hoaks CPNS</h1>
      <p className="muted">Tempel pesan Telegram, WhatsApp, atau tautan. Kami cocokkan ke sumber resmi dan berita.</p>
      {quota ? <p className="muted" style={{ fontSize: 13 }}>{quota}</p> : null}

      <div className="card" style={{ marginTop: 12 }}>
        <textarea
          className="field"
          rows={6}
          placeholder="Contoh: katanya pendaftaran diperpanjang..."
          value={claim}
          onChange={(e) => setClaim(e.target.value)}
        />
        <label className="btn btn-ghost" style={{ width: "100%", marginTop: 10, cursor: "pointer" }}>
          Pilih berkas teks
          <input
            type="file"
            accept=".txt,text/plain"
            hidden
            onChange={(e) => onFile(e.target.files?.[0])}
          />
        </label>
        <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>Isi berkas dibaca di HP-mu saja, tidak dikirim sebagai dokumen.</p>
        <button className="btn" style={{ width: "100%", marginTop: 12 }} disabled={loading || claim.trim().length < 8} onClick={submit}>
          {loading ? "Lagi nyari sumber..." : "Cek sekarang"}
        </button>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
          {EXAMPLES.map((example) => (
            <button key={example} className="pill" style={{ border: 0, cursor: "pointer" }} onClick={() => setClaim(example)}>
              {example.slice(0, 42)}…
            </button>
          ))}
        </div>
      </div>

      {error ? <p style={{ color: "#b42318" }}>{error}</p> : null}

      {result ? (
        <section style={{ marginTop: 16 }}>
          <div className="card" style={{ borderColor: tone }}>
            <div className="pill" style={{ background: "#f4efe6", color: tone }}>{result.verdict}</div>
            <p style={{ lineHeight: 1.5 }}>{result.summary}</p>
            <ul style={{ paddingLeft: 18, marginBottom: 8 }}>
              {result.reasons.map((reason) => <li key={reason} style={{ marginBottom: 4 }}>{reason}</li>)}
            </ul>
            <p className="disclaimer">
              Mode {result.mode === "contoh" ? "contoh" : "langsung"}
              {result.reused === "faq" ? " · dari FAQ" : ""}
              {result.reused === "mirip" ? " · pertanyaan mirip" : ""}
              {result.cached ? " · hasil cache" : ""}
              . Ini bantuan cek, bukan keputusan resmi.
            </p>
          </div>
          <h2 style={{ fontSize: 18 }}>Sumber yang bisa dibuka</h2>
          <EvidenceList items={result.evidence} />
        </section>
      ) : null}
    </div>
  );
}
