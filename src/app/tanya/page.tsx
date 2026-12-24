"use client";

import { useEffect, useRef, useState } from "react";
import { TalkArt } from "@/components/Art";
import { EvidenceList } from "@/components/EvidenceList";
import { Searching } from "@/components/Searching";
import { QuotaNote, type Quota } from "@/components/QuotaNote";
import type { AskResult } from "@/lib/types";

const PROMPTS = [
  "Kapan masa sanggah CPNS 2026?",
  "Berapa passing grade SKD kebutuhan umum?",
  "Apa yang harus disiapkan kalau dinyatakan TMS?",
  "Apakah nilai SKD 2024 masih bisa dipakai?",
];

export default function TanyaPage() {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<AskResult | null>(null);
  const [quota, setQuota] = useState<Quota | null>(null);
  const [asked, setAsked] = useState("");
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/quota")
      .then((r) => r.json())
      .then((d) => setQuota(d.tanya))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!loading && !result) return;
    top.current?.scrollIntoView({ block: "start" });
    // Fokus pindah ke hasil supaya pembaca layar langsung membacanya.
    if (result) top.current?.focus({ preventScroll: true });
  }, [loading, result]);

  async function submit(text = question) {
    setLoading(true);
    setError("");
    setResult(null);
    setAsked(text);
    try {
      const res = await fetch("/api/tanya", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: text }),
      });
      const data = await res.json();
      if (typeof data.quotaRemaining === "number") setQuota({ remaining: data.quotaRemaining, limit: data.quotaLimit, bonus: data.quotaBonus });
      if (!res.ok) throw new Error(data.error || "Jawaban gagal dimuat. Coba lagi sebentar.");
      setResult(data);
      setQuestion("");
    } catch (err) {
      setQuestion(text);
      setError(err instanceof Error ? err.message : "Gagal mencari");
    } finally {
      setLoading(false);
    }
  }

  const form = (
    <form className="form" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <label htmlFor="tanya">{result ? "Pertanyaan lain" : "Pertanyaanmu"}</label>
      <textarea
        id="tanya"
        className="field"
        rows={result ? 2 : 3}
        maxLength={1000}
        value={question}
        placeholder="Contoh: ijazah masih SKL, boleh daftar?"
        onChange={(e) => setQuestion(e.target.value)}
      />
      {error ? <p className="error" role="alert">{error}</p> : null}
      <div className="actions">
        <button className="btn" disabled={question.trim().length < 6}>Cari jawaban</button>
        <QuotaNote quota={quota} unit="pertanyaan" />
      </div>
    </form>
  );

  const prompts = PROMPTS.filter((prompt) => prompt !== asked || !result);
  const samples = (
    <div className="samples">
      <p className="label">Sering ditanyakan, tidak mengurangi kuota</p>
      <ul>
        {prompts.map((prompt) => (
          <li key={prompt}><button type="button" onClick={() => submit(prompt)}>{prompt}</button></li>
        ))}
      </ul>
    </div>
  );

  if (loading) {
    return (
      <div ref={top} className="narrow anchor">
        <Searching label="Pertanyaanmu" text={asked} detail="Mencari di situs resmi dan berita, lalu merangkum jawabannya." />
      </div>
    );
  }

  if (result) {
    return (
      <div ref={top} tabIndex={-1} className="reading anchor">
        <article>
          <p className="label">Pertanyaanmu</p>
          <h1 className="asked">{asked}</h1>
          <p className="answer">{result.answer}</p>
          {result.usedLlm ? <p className="small muted" style={{ marginTop: 14 }}>Dirangkum AI dari sumber yang tampil. Cocokkan sebelum dipakai.</p> : null}
        </article>
        <aside><EvidenceList title="Sumber" items={result.evidence} /></aside>
        <div className="next">
          {form}
          {samples}
        </div>
      </div>
    );
  }

  return (
    <div className="hero" data-color="persik" data-art>
      <h1>Tanya aturan CPNS</h1>
      <p className="lead">Dokumen, masa sanggah, passing grade, atau jadwal. Setiap jawaban disertai sumbernya.</p>
      {form}
      {samples}
      <TalkArt />
    </div>
  );
}
