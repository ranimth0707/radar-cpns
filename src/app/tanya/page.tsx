"use client";

import { useState } from "react";
import { EvidenceList } from "@/components/EvidenceList";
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

  async function submit(text = question) {
    setLoading(true);
    setError("");
    setResult(null);
    setQuestion(text);
    try {
      const res = await fetch("/api/tanya", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mencari");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mencari");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1 style={{ fontSize: 28, marginBottom: 8 }}>Tanya CPNS</h1>
      <p className="muted">Soal dokumen, sanggah, passing grade, jadwal, atau pengumuman instansi. Jawaban selalu disertai sumber.</p>
      <div className="card" style={{ marginTop: 12 }}>
        <textarea
          className="field"
          rows={4}
          value={question}
          placeholder="Tulis pertanyaanmu..."
          onChange={(e) => setQuestion(e.target.value)}
        />
        <button className="btn" style={{ width: "100%", marginTop: 12 }} disabled={loading || question.trim().length < 6} onClick={() => submit()}>
          {loading ? "Lagi cari di sumber..." : "Cari jawaban"}
        </button>
        <div style={{ display: "grid", gap: 6, marginTop: 10 }}>
          {PROMPTS.map((prompt) => (
            <button key={prompt} className="btn btn-ghost" style={{ justifyContent: "flex-start" }} onClick={() => submit(prompt)}>
              {prompt}
            </button>
          ))}
        </div>
      </div>
      {error ? <p style={{ color: "#b42318" }}>{error}</p> : null}
      {result ? (
        <section style={{ marginTop: 16 }}>
          <div className="card">
            <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.55, marginTop: 0 }}>{result.answer}</p>
            <p className="disclaimer">
              Mode {result.mode === "contoh" ? "contoh" : "langsung"}
              {result.usedLlm ? " · dirangkum AI" : " · disusun dari cuplikan sumber"}
              {result.cached ? " · cache" : ""}.
            </p>
          </div>
          <h2 style={{ fontSize: 18 }}>Sumber</h2>
          <EvidenceList items={result.evidence} />
        </section>
      ) : null}
    </div>
  );
}
