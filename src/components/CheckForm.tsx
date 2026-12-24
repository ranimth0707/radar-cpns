"use client";

import { useEffect, useRef, useState } from "react";
import { EvidenceList } from "@/components/EvidenceList";
import { Searching } from "@/components/Searching";
import { QuotaNote, type Quota } from "@/components/QuotaNote";
import type { CheckResult, Verdict } from "@/lib/types";

const EXAMPLES = [
  "Pendaftaran CPNS 2026 diperpanjang sampai 27 Desember",
  "Bayar 2 juta ke admin biar lolos seleksi administrasi, ada orang dalam",
  "Hasil seleksi administrasi diumumkan 5-8 Januari 2027",
];

const VERDICTS: { value: Verdict; tone: string; soft: string; mark: string; next: string[] }[] = [
  {
    value: "Terverifikasi resmi",
    tone: "var(--ok)",
    soft: "var(--ok-soft)",
    mark: "M14 25l7 7 14-16",
    next: ["Buka sumbernya dan baca pengumuman aslinya.", "Cocokkan dengan status di akun SSCASN-mu."],
  },
  {
    value: "Belum terverifikasi",
    tone: "var(--unsure)",
    soft: "var(--unsure-soft)",
    mark: "M24 13v14M24 34v1",
    next: ["Jangan teruskan dulu.", "Cari pengumumannya di sscasn.bkn.go.id atau situs instansi yang disebut."],
  },
  {
    value: "Kemungkinan hoaks/penipuan",
    tone: "var(--bad)",
    soft: "var(--bad-soft)",
    mark: "M16 16l16 16M32 16L16 32",
    next: [
      "Jangan transfer uang dan jangan kirim NIK, KTP, atau KK.",
      "Jangan teruskan pesannya. Simpan tangkapan layar sebagai bukti.",
      "Beri tahu grup tempat kamu menerimanya.",
    ],
  },
];

function replyLink(result: CheckResult): string {
  const source = result.evidence.find((e) => e.kind === "resmi") ?? result.evidence[0];
  const text = [
    `Sudah dicek di Bekal CPNS: ${result.verdict}.`,
    result.summary,
    source ? `Sumber: ${source.url}` : "",
  ].filter(Boolean).join("\n\n");
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function CheckForm() {
  const [claim, setClaim] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<CheckResult | null>(null);
  const [quota, setQuota] = useState<Quota | null>(null);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/quota")
      .then((r) => r.json())
      .then((d) => setQuota(d.cek))
      .catch(() => undefined);
  }, []);

  async function onFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 400_000) {
      setError("Berkasnya terlalu besar. Tempel bagian pesannya saja.");
      return;
    }
    setClaim((await file.text()).slice(0, 4000));
    setError("");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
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
      if (typeof data.quotaRemaining === "number") setQuota({ remaining: data.quotaRemaining, limit: data.quotaLimit, bonus: data.quotaBonus });
      if (!res.ok) throw new Error(data.error || "Pengecekan gagal. Coba lagi sebentar.");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pengecekan gagal. Coba lagi sebentar.");
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setResult(null);
    setClaim("");
    requestAnimationFrame(() => document.getElementById("klaim")?.focus());
  }

  // Hasil menggantikan formulir, jadi layar dibawa ke awal hasil.
  useEffect(() => {
    if (!loading && !result) return;
    top.current?.scrollIntoView({ block: "start" });
    // Fokus pindah ke hasil supaya pembaca layar langsung membacanya.
    if (result) top.current?.focus({ preventScroll: true });
  }, [loading, result]);

  const verdict = VERDICTS.find((v) => v.value === result?.verdict);

  return (
    <div ref={top} tabIndex={-1} className="anchor">
      {loading ? (
        <Searching
          label="Pesan yang dicek"
          text={claim}
          detail="Mencari di pengumuman resmi dan berita, lalu mencocokkan isinya."
        />
      ) : null}

      {result && verdict ? (
        <section className="result" style={{ "--tone": verdict.tone, "--tone-soft": verdict.soft } as React.CSSProperties}>
          <p className="label">Pesan yang dicek</p>
          <blockquote className="quoted">{claim}</blockquote>
          <div className="verdict">
            <div>
              <svg viewBox="0 0 48 48" aria-hidden>
                <circle cx="24" cy="24" r="24" fill="#fff" />
                <path d={verdict.mark} fill="none" stroke="var(--tone)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <h2>{result.verdict}</h2>
            </div>
            <p>{result.summary}</p>
          </div>

          <div className="todo">
            <h3>Yang sebaiknya kamu lakukan</h3>
            <ol>{verdict.next.map((step) => <li key={step}>{step}</li>)}</ol>
          </div>
          <div className="actions">
            <button type="button" className="btn" onClick={reset}>Cek pesan lain</button>
            <a className="btn btn-line" href={replyLink(result)} target="_blank" rel="noreferrer">Balas ke grup WhatsApp</a>
          </div>

          <h2 style={{ marginTop: 36 }}>Alasannya</h2>
          <ul className="reasons">
            {result.reasons.map((reason) => <li key={reason}>{reason}</li>)}
          </ul>
          <EvidenceList title="Sumber yang dibandingkan" items={result.evidence} />
        </section>
      ) : null}

      {!loading && !result ? (
        <>
          <form className="form" onSubmit={submit}>
            <label htmlFor="klaim">Pesan atau tautan yang mau dicek</label>
            <textarea
              id="klaim"
              className="field"
              rows={4}
              maxLength={4000}
              placeholder="Tempel pesan dari grup di sini"
              value={claim}
              onChange={(e) => setClaim(e.target.value)}
            />
            {error ? <p className="error" role="alert">{error}</p> : null}
            <div className="actions">
              <button className="btn" disabled={claim.trim().length < 8}>Cek pesan</button>
              <label className="link" style={{ cursor: "pointer" }}>
                Ambil dari berkas .txt
                <input className="sr" type="file" accept=".txt,text/plain" onChange={(e) => onFile(e.target.files?.[0])} />
              </label>
              <QuotaNote quota={quota} unit="cek" />
            </div>
          </form>
          <div className="samples">
            <p className="label">Coba dengan contoh</p>
            <ul>
              {EXAMPLES.map((example) => (
                <li key={example}><button type="button" onClick={() => setClaim(example)}>{example}</button></li>
              ))}
            </ul>
          </div>
        </>
      ) : null}
    </div>
  );
}
