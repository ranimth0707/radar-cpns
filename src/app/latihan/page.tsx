"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

type PublicQuestion = {
  id: string;
  section: "TWK" | "TIU" | "TKP";
  prompt: string;
  choices: { id: string; text: string }[];
};

type ScoreResult = {
  twk: number;
  tiu: number;
  tkp: number;
  passed: boolean;
  weakest: { section: string; score: number; pass: number; gap: number };
  plan: { daysLeft: number; focus: string; blocks: string[] };
  review: { id: string; section: string; prompt: string; chosen: string; best: string; explain: string; ok: boolean }[];
  mode: "sample" | "full";
};

export default function LatihanPage() {
  const [mode, setMode] = useState<"sample" | "full">("sample");
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<ScoreResult | null>(null);
  const [error, setError] = useState("");
  const [needLogin, setNeedLogin] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);
  const [shareNote, setShareNote] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => setUserName(d.user?.name ?? null)).catch(() => undefined);
  }, []);

  async function start(nextMode: "sample" | "full") {
    setError("");
    setResult(null);
    setNeedLogin(false);
    const res = await fetch(`/api/latihan?mode=${nextMode}`);
    const data = await res.json();
    if (res.status === 401) {
      setNeedLogin(true);
      return;
    }
    if (!res.ok) {
      setError(data.error || "Gagal memuat soal");
      return;
    }
    setMode(nextMode);
    setQuestions(data.questions);
    setAnswers({});
    setIndex(0);
  }

  async function finish() {
    const res = await fetch("/api/latihan", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mode, answers }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Gagal menilai");
      return;
    }
    setResult(data);
  }

  const current = questions[index];
  const progress = questions.length ? Math.round(((index + (answers[current?.id] ? 1 : 0)) / questions.length) * 100) : 0;

  const shareText = useMemo(() => {
    if (!result) return "";
    const weak = result.weakest;
    if (weak.gap > 0) return `${weak.section}-ku ${weak.score}, kurang ${weak.gap} dari passing grade 😬`;
    return `SKD mini-ku TWK ${result.twk}, TIU ${result.tiu}, TKP ${result.tkp}. Lanjut gas!`;
  }, [result]);

  function downloadCard() {
    if (!result || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = 1080;
    canvas.height = 1350;
    ctx.fillStyle = "#f4efe6";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#0f6e62";
    ctx.fillRect(0, 0, canvas.width, 180);
    ctx.fillStyle = "white";
    ctx.font = "700 42px sans-serif";
    ctx.fillText("Radar CPNS", 72, 80);
    ctx.font = "500 28px sans-serif";
    ctx.fillText("Latihan SKD · bukan nilai resmi", 72, 130);
    ctx.fillStyle = "#1c2421";
    ctx.font = "800 54px sans-serif";
    wrap(ctx, shareText, 72, 280, 920, 68);
    const rows = [
      ["TWK", result.twk, 65],
      ["TIU", result.tiu, 80],
      ["TKP", result.tkp, 166],
    ] as const;
    rows.forEach((row, i) => {
      const y = 520 + i * 160;
      ctx.fillStyle = "white";
      roundRect(ctx, 72, y, 936, 130, 28);
      ctx.fill();
      ctx.fillStyle = "#1c2421";
      ctx.font = "700 36px sans-serif";
      ctx.fillText(row[0], 110, y + 55);
      ctx.font = "800 48px sans-serif";
      ctx.fillText(String(row[1]), 110, y + 105);
      ctx.fillStyle = row[1] >= row[2] ? "#0f6e62" : "#b42318";
      ctx.font = "600 28px sans-serif";
      ctx.fillText(row[1] >= row[2] ? `Aman, batas ${row[2]}` : `Kurang ${row[2] - row[1]}`, 420, y + 80);
    });
    ctx.fillStyle = "#5c675f";
    ctx.font = "500 26px sans-serif";
    ctx.fillText("Bukan situs resmi BKN/SSCASN", 72, 1260);
    const link = document.createElement("a");
    link.download = "hasil-skd-radar-cpns.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
    fetch("/api/track", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ path: "/latihan/share" }),
    }).catch(() => undefined);
  }

  async function share() {
    if (!shareText) return;
    const text = `${shareText} — Radar CPNS`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Hasil latihan SKD", text });
        setShareNote("Siap dibagikan.");
        return;
      }
      await navigator.clipboard.writeText(text);
      setShareNote("Teks hasil sudah disalin. Tempel di chat atau story.");
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        setShareNote("Teks hasil sudah disalin. Tempel di chat atau story.");
      } catch {
        setShareNote(text);
      }
    }
  }

  if (result) {
    return (
      <div>
        <h1 style={{ fontSize: 28 }}>Hasil latihan</h1>
        <div className="card">
          <p style={{ fontSize: 22, fontWeight: 800, marginTop: 0 }}>{shareText}</p>
          <p className="muted">Nilai ini perkiraan dari paket mini, diproyeksikan ke skala SKD. Passing grade umum: TWK 65, TIU 80, TKP 166. Ketiganya wajib.</p>
          <div style={{ display: "grid", gap: 8 }}>
            {[
              ["TWK", result.twk, 65],
              ["TIU", result.tiu, 80],
              ["TKP", result.tkp, 166],
            ].map(([label, score, pass]) => (
              <div key={String(label)} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
                <strong>{label}</strong>
                <span>{score} / batas {pass}</span>
              </div>
            ))}
          </div>
          <p><strong>Paling perlu dikejar:</strong> {result.weakest.section}</p>
          <button className="btn" style={{ width: "100%" }} onClick={downloadCard}>Unduh kartu hasil</button>
          <button className="btn btn-ghost" style={{ width: "100%", marginTop: 8 }} onClick={share}>Bagikan</button>
          {shareNote ? <p className="muted" style={{ marginBottom: 0 }}>{shareNote}</p> : null}
          <canvas ref={canvasRef} style={{ display: "none" }} />
        </div>
        <section className="card" style={{ marginTop: 12 }}>
          <h2 style={{ marginTop: 0, fontSize: 18 }}>Rencana sampai SKD</h2>
          <ul>{result.plan.blocks.map((block) => <li key={block} style={{ marginBottom: 6 }}>{block}</li>)}</ul>
        </section>
        <section style={{ marginTop: 12 }}>
          <h2 style={{ fontSize: 18 }}>Pembahasan</h2>
          {result.review.map((item) => (
            <article key={item.id} className="card" style={{ marginBottom: 8 }}>
              <div className="pill">{item.section}</div>
              <p style={{ fontWeight: 700 }}>{item.prompt}</p>
              <p className="muted">Jawabanmu: {item.chosen}</p>
              <p>Yang lebih tepat: {item.best}</p>
              <p className="muted">{item.explain}</p>
            </article>
          ))}
        </section>
        {mode === "sample" ? (
          <p style={{ marginTop: 12 }}>
            Mau paket lebih panjang? <Link href="/daftar">Daftar akun gratis</Link>, tanpa biaya.
          </p>
        ) : null}
      </div>
    );
  }

  if (!questions.length) {
    return (
      <div>
        <h1 style={{ fontSize: 28 }}>Latihan SKD</h1>
        <p className="muted">Soal orisinal, bukan bocoran. Paket contoh gratis. Paket lengkap kebuka setelah daftar. Latihan tidak memakai kuota cek atau tanya, dan tidak memanggil pencarian berbayar.</p>
        <div className="card" style={{ display: "grid", gap: 8 }}>
          <button className="btn" onClick={() => start("sample")}>Mulai paket contoh</button>
          <button className="btn btn-ghost" onClick={() => start("full")}>
            {userName ? "Mulai paket lengkap" : "Paket lengkap · perlu akun"}
          </button>
          {needLogin ? (
            <p>Masuk atau daftar dulu. <Link href="/daftar">Buat akun</Link> · <Link href="/masuk">Masuk</Link></p>
          ) : null}
          {error ? <p style={{ color: "#b42318" }}>{error}</p> : null}
        </div>
        <p className="disclaimer" style={{ marginTop: 12 }}>
          Passing grade 2026 kebutuhan umum mengikuti KepmenPANRB 674/2026: TWK ≥ 65, TIU ≥ 80, TKP ≥ 166.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="muted" style={{ fontSize: 13 }}>{current.section} · soal {index + 1} dari {questions.length}</div>
      <div style={{ height: 8, background: "#eadfce", borderRadius: 99, margin: "8px 0 14px" }}>
        <div style={{ width: `${progress}%`, height: 8, background: "var(--teal)", borderRadius: 99 }} />
      </div>
      <div className="card">
        <h1 style={{ fontSize: 22, marginTop: 0 }}>{current.prompt}</h1>
        <div style={{ display: "grid", gap: 8 }}>
          {current.choices.map((choice) => (
            <button
              key={choice.id}
              className="btn btn-ghost"
              style={{
                justifyContent: "flex-start",
                textAlign: "left",
                background: answers[current.id] === choice.id ? "#e5f4f0" : "white",
              }}
              onClick={() => setAnswers((prev) => ({ ...prev, [current.id]: choice.id }))}
            >
              {choice.text}
            </button>
          ))}
        </div>
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <button className="btn btn-ghost" disabled={index === 0} onClick={() => setIndex((n) => n - 1)}>Sebelumnya</button>
        {index < questions.length - 1 ? (
          <button className="btn" style={{ flex: 1 }} disabled={!answers[current.id]} onClick={() => setIndex((n) => n + 1)}>Lanjut</button>
        ) : (
          <button className="btn" style={{ flex: 1 }} disabled={Object.keys(answers).length < questions.length} onClick={finish}>Lihat hasil</button>
        )}
      </div>
    </div>
  );
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(" ");
  let line = "";
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, yy);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
