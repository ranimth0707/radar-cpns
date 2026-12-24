"use client";

import Link from "next/link";
import { SheetArt } from "@/components/Art";
import { useEffect, useMemo, useRef, useState } from "react";

type PublicQuestion = {
  id: string;
  section: "TWK" | "TIU" | "TKP";
  prompt: string;
  choices: { id: string; text: string }[];
};

const LETTERS = "ABCDE";
const SECTIONS = ["TWK", "TIU", "TKP"] as const;
const MAX = { TWK: 150, TIU: 175, TKP: 225 };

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

type Saved = { mode: "sample" | "full"; questions: PublicQuestion[]; answers: Record<string, string>; index: number };

const SAVE_KEY = "bekal-latihan";

function readSaved(): Saved | null {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) ?? "null") as Saved | null;
    return saved?.questions?.length && saved.answers && saved.questions[saved.index] ? saved : null;
  } catch {
    return null;
  }
}

function writeSaved(saved: Saved | null) {
  try {
    if (saved) localStorage.setItem(SAVE_KEY, JSON.stringify(saved));
    else localStorage.removeItem(SAVE_KEY);
  } catch {
    // Penyimpanan peramban bisa dimatikan. Latihan tetap jalan tanpa simpanan.
  }
}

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
  const [full, setFull] = useState<number | null>(null);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [onlyWrong, setOnlyWrong] = useState(false);
  const [sending, setSending] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setSaved(readSaved());
    fetch("/api/latihan?mode=info").then((r) => r.json()).then((d) => setFull(d.full)).catch(() => undefined);
    fetch("/api/auth/me").then((r) => r.json()).then((d) => setUserName(d.user?.name ?? null)).catch(() => undefined);
  }, []);

  const current = questions[index];
  const answered = Object.keys(answers).length;

  // Jawaban disimpan di peramban supaya tidak hilang saat halaman tertutup.
  useEffect(() => {
    if (questions.length && !result && answered) writeSaved({ mode, questions, answers, index });
  }, [mode, questions, answers, answered, index, result]);

  function go(next: number) {
    setIndex(next);
    setShowMap(false);
    window.scrollTo(0, 0);
  }

  function resume() {
    if (!saved) return;
    setMode(saved.mode);
    setQuestions(saved.questions);
    setAnswers(saved.answers);
    setIndex(saved.index);
    window.scrollTo(0, 0);
  }

  function leave() {
    setSaved(readSaved());
    setQuestions([]);
    setResult(null);
    setError("");
    window.scrollTo(0, 0);
  }

  useEffect(() => {
    if (!current || result) return;
    function onKey(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const choice = e.key.length === 1 ? current.choices[LETTERS.indexOf(e.key.toUpperCase())] : undefined;
      if (choice) setAnswers((prev) => ({ ...prev, [current.id]: choice.id }));
      const onControl = e.target instanceof Element && e.target.closest("button, a, summary");
      if (e.key === "Enter" && !onControl && index < questions.length - 1) go(index + 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, index, questions.length, result]);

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
    setOnlyWrong(false);
    setShareNote("");
    window.scrollTo(0, 0);
  }

  async function finish() {
    setSending(true);
    setError("");
    const res = await fetch("/api/latihan", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mode, answers, ids: questions.map((q) => q.id) }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setSending(false);
    if (!res?.ok || !data) {
      setError(data?.error || "Gagal menilai. Jawabanmu masih tersimpan, coba lagi.");
      return;
    }
    writeSaved(null);
    setResult(data);
    window.scrollTo(0, 0);
  }

  const shareText = useMemo(() => {
    if (!result) return "";
    const weak = result.weakest;
    if (weak.gap > 0) return `${weak.section}-ku ${weak.score}, kurang ${weak.gap} dari passing grade`;
    return `Latihan SKD-ku: TWK ${result.twk}, TIU ${result.tiu}, TKP ${result.tkp}.`;
  }, [result]);

  function downloadCard() {
    if (!result || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = 1080;
    canvas.height = 1350;
    const font = getComputedStyle(document.body).fontFamily;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffd23c";
    ctx.fillRect(0, 0, canvas.width, 480);
    ctx.fillStyle = "#121c3a";
    ctx.font = `800 40px ${font}`;
    ctx.fillText("Bekal CPNS", 72, 130);
    ctx.font = `800 68px ${font}`;
    wrap(ctx, shareText, 72, 260, 920, 78);
    const rows = [
      ["TWK", result.twk, 65],
      ["TIU", result.tiu, 80],
      ["TKP", result.tkp, 166],
    ] as const;
    rows.forEach(([label, score, pass], i) => {
      const y = 580 + i * 200;
      const max = MAX[label];
      ctx.fillStyle = "#121c3a";
      ctx.font = `800 52px ${font}`;
      ctx.fillText(`${label} ${score}`, 72, y);
      ctx.fillStyle = score >= pass ? "#0a6b3d" : "#bf1526";
      ctx.font = `700 32px ${font}`;
      ctx.textAlign = "right";
      ctx.fillText(score >= pass ? `Lewat batas ${pass}` : `Kurang ${pass - score} dari ${pass}`, 1008, y);
      ctx.textAlign = "left";
      ctx.fillStyle = "#d8deeb";
      ctx.fillRect(72, y + 28, 936, 44);
      ctx.fillStyle = score >= pass ? "#0a6b3d" : "#bf1526";
      ctx.fillRect(72, y + 28, (936 * score) / max, 44);
      ctx.fillStyle = "#121c3a";
      ctx.fillRect(72 + (936 * pass) / max, y + 16, 5, 68);
    });
    ctx.fillStyle = "#535e7a";
    ctx.font = `500 28px ${font}`;
    ctx.fillText("Perkiraan dari latihan, bukan nilai resmi BKN.", 72, 1270);
    const link = document.createElement("a");
    link.download = "hasil-skd-bekal-cpns.png";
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
    const text = `${shareText} (Bekal CPNS)`;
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
    const scores = [
      ["TWK", result.twk, 65],
      ["TIU", result.tiu, 80],
      ["TKP", result.tkp, 166],
    ] as const;
    const right = result.review.filter((item) => item.ok).length;
    const wrong = result.review.length - right;
    const review = result.review.map((item, i) => ({ ...item, number: i + 1 })).filter((item) => !onlyWrong || !item.ok);
    return (
      <div className="wide">
        <div className="outcome" data-pass={result.passed}>
        <p className="num"><strong>Hasil latihan · {right} dari {result.review.length} jawaban tepat</strong></p>
        <h1>{result.passed ? "Ketiga nilai lewat batas" : `${result.weakest.section} masih kurang ${result.weakest.gap}`}</h1>
        <p className="lead">
          Perkiraan dari {result.review.length} soal yang diproyeksikan ke skala SKD, jadi satu soal sangat berpengaruh.
          Bukan nilai resmi.
        </p>
        </div>
        <div className="scores">
          {scores.map(([label, score, pass]) => (
            <div key={label} className="score num" style={{ "--tone": score >= pass ? "var(--ok)" : "var(--bad)" } as React.CSSProperties}>
              <div>
                <strong>{label} {score}</strong>
                <span className="small" style={{ color: "var(--tone)", fontWeight: 700 }}>
                  {score >= pass ? `Lewat batas ${pass}` : `Kurang ${pass - score} dari ${pass}`}
                </span>
              </div>
              <div className="meter" aria-hidden>
                <i style={{ width: `${(score / MAX[label]) * 100}%` }} />
                <b style={{ left: `${(pass / MAX[label]) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
        <div className="actions" style={{ marginTop: 20 }}>
          <a className="btn" href="#pembahasan">Lihat pembahasan</a>
          <button className="btn btn-line" onClick={() => start(mode)}>Ulangi latihan</button>
          <button className="link" onClick={downloadCard}>Unduh gambar</button>
          <button className="link" onClick={share}>Bagikan</button>
        </div>
        {shareNote ? <p className="small muted" role="status">{shareNote}</p> : null}
        <canvas ref={canvasRef} hidden />

        <section className="block">
          <h2>Rencana sampai SKD</h2>
          <ul className="reasons">{result.plan.blocks.map((block) => <li key={block}>{block}</li>)}</ul>
        </section>
        <section className="block anchor" id="pembahasan">
          <h2>Pembahasan</h2>
          {right > 0 && wrong > 0 ? (
            <div className="filter num" role="group" aria-label="Saring pembahasan">
              <button aria-pressed={!onlyWrong} onClick={() => setOnlyWrong(false)}>Semua {result.review.length}</button>
              <button aria-pressed={onlyWrong} onClick={() => setOnlyWrong(true)}>Belum tepat {wrong}</button>
            </div>
          ) : null}
          <ol className="rows review">
            {review.map((item) => (
              <li key={item.id}>
                <details>
                  <summary>
                    <span className="bubble num" data-ok={item.ok}>{item.number}</span>
                    <span>
                      <span className="tag" style={{ color: item.ok ? "var(--ok)" : "var(--bad)" }}>
                        {item.section} · {item.ok ? "Tepat" : "Belum tepat"}
                      </span>
                      <h3>{item.prompt}</h3>
                    </span>
                  </summary>
                  <dl>
                    <dt>Jawabanmu</dt>
                    <dd>{item.chosen}</dd>
                    {item.chosen !== item.best ? <><dt>Lebih tepat</dt><dd><strong>{item.best}</strong></dd></> : null}
                    <dt>Kenapa</dt>
                    <dd>{item.explain}</dd>
                  </dl>
                </details>
              </li>
            ))}
          </ol>
        </section>
        {mode === "sample" && !userName ? (
          <p className="block"><Link className="link" href="/daftar">Daftar gratis untuk membuka paket lengkap</Link></p>
        ) : null}
      </div>
    );
  }

  if (!questions.length) {
    return (
      <div>
        <h1>Latihan SKD</h1>
        <p className="lead">Soal orisinal dengan pembahasan, bukan bocoran. Tidak mengurangi kuota cek dan tanya.</p>
        {saved ? (
          <div className="resume">
            <div>
              <h2>Latihanmu belum selesai</h2>
              <p className="small num">{Object.keys(saved.answers).length} dari {saved.questions.length} soal sudah dijawab</p>
              <div className="meter" aria-hidden><i style={{ width: `${(Object.keys(saved.answers).length / saved.questions.length) * 100}%` }} /></div>
            </div>
            <button className="btn" onClick={resume}>Lanjutkan</button>
          </div>
        ) : null}
        <div className="packs">
          <section>
            <h2>9 soal</h2>
            <p>Tiga soal tiap bagian. Langsung mulai tanpa akun.</p>
            <div className="actions"><button className="btn" onClick={() => start("sample")}>Mulai 9 soal</button></div>
            <SheetArt />
          </section>
          <section>
            <h2>{full ? `${full} soal` : "Paket lengkap"}</h2>
            <p>TWK, TIU, dan TKP lengkap. Perlu akun gratis.</p>
            <div className="actions"><button className="btn" onClick={() => start("full")}>Mulai paket lengkap</button></div>
            {needLogin ? (
              <p role="alert"><Link href="/daftar" style={{ textDecoration: "underline" }}>Buat akun</Link> atau <Link href="/masuk" style={{ textDecoration: "underline" }}>masuk</Link> dulu untuk membuka paket ini.</p>
            ) : null}
          </section>
        </div>
        {error ? <p className="error" role="alert">{error}</p> : null}
        <p className="small muted" style={{ marginTop: 16 }}>
          SKD asli berisi 110 soal. Batas nilai kebutuhan umum menurut KepmenPANRB 674/2026: TWK 65, TIU 80, TKP 166.
        </p>
      </div>
    );
  }

  const left = questions.length - answered;
  const firstEmpty = questions.findIndex((q) => !answers[q.id]);
  const last = index === questions.length - 1;

  return (
    <div className="exam">
      <header className="exam-top">
        <div>
          <p className="num"><strong>{current.section}</strong> · Soal {index + 1} dari {questions.length}</p>
          <button className="link map-toggle" aria-expanded={showMap} aria-controls="peta-soal" onClick={() => setShowMap((v) => !v)}>
            {showMap ? "Tutup nomor" : "Lihat nomor"}
          </button>
          <button className="link" onClick={leave}>Keluar</button>
        </div>
        <div className="meter" role="progressbar" aria-label="Soal terjawab" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={answered}>
          <i style={{ width: `${(answered / questions.length) * 100}%` }} />
        </div>
      </header>

      <nav id="peta-soal" className="grid-card" data-open={showMap} aria-label="Nomor soal">
        {SECTIONS.map((section) => (
          <section key={section}>
            <p className="label">{section}</p>
            <div>
              {questions.map((q, i) =>
                q.section === section ? (
                  <button
                    key={q.id}
                    className="num"
                    data-done={Boolean(answers[q.id])}
                    aria-current={i === index}
                    aria-label={`Nomor ${i + 1}, ${answers[q.id] ? "sudah dijawab" : "belum dijawab"}`}
                    onClick={() => go(i)}
                  >
                    {i + 1}
                  </button>
                ) : null,
              )}
            </div>
          </section>
        ))}
        <p className="small num">{answered} dari {questions.length} terisi</p>
      </nav>

      <section>
        <fieldset key={current.id}>
          <legend className="question">{current.prompt}</legend>
          <div className="choices">
            {current.choices.map((choice, i) => (
              <label key={choice.id}>
                <input
                  type="radio"
                  name={current.id}
                  checked={answers[current.id] === choice.id}
                  onChange={() => setAnswers((prev) => ({ ...prev, [current.id]: choice.id }))}
                />
                <span className="bubble" aria-hidden>{LETTERS[i]}</span>
                <span>{choice.text}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <p className="small muted keys">Bisa pakai papan ketik: tekan huruf pilihan untuk menjawab, Enter untuk lanjut.</p>
        {error ? <p className="error" role="alert">{error}</p> : null}
        <div className="exam-bar">
          <button className="btn btn-line" disabled={index === 0} onClick={() => go(index - 1)}>Sebelumnya</button>
          {!last ? (
            <button className="btn" onClick={() => go(index + 1)}>Berikutnya</button>
          ) : left > 0 ? (
            <button className="btn" disabled={firstEmpty === index} onClick={() => go(firstEmpty)}>
              {firstEmpty === index ? "Jawab dulu" : `Isi ${left} soal kosong`}
            </button>
          ) : (
            <button className="btn" disabled={sending} onClick={finish}>{sending ? "Menilai…" : "Lihat hasil"}</button>
          )}
        </div>
      </section>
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
