"use client";

import { useEffect, useState } from "react";

const SECTIONS = ["TWK", "TIU", "TKP"] as const;
type Section = (typeof SECTIONS)[number];
type Draft = {
  id: string;
  section: Section;
  topic: string;
  prompt: string;
  explain: string;
  choices: { id: string; text: string; score: number }[];
  sources: string[];
  checkOk: boolean;
  checkNote: string;
};
type Snapshot = { drafts: Draft[]; live: Record<Section, number>; saved?: number };

export function QuestionReview() {
  const [data, setData] = useState<Snapshot | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/questions").then((r) => (r.ok ? r.json() : null)).then(setData).catch(() => undefined);
  }, []);

  async function send(key: string, body: Record<string, string>) {
    setBusy(key);
    setError("");
    setNote("");
    try {
      const res = await fetch("/api/admin/questions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const next = await res.json();
      if (!res.ok) throw new Error(next.error || "Gagal. Coba lagi.");
      setData(next);
      if (next.saved) setNote(`${next.saved} soal baru siap ditinjau.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal. Coba lagi.");
    } finally {
      setBusy(null);
    }
  }

  if (!data) return null;
  return (
    <section className="block">
      <h2>Soal dari topik medsos</h2>
      <p className="muted" style={{ marginTop: 6 }}>
        Agen melihat topik yang ramai di TikTok, X, dan YouTube, lalu menulis 5 soal baru. Soal terbit setelah kamu setujui.
      </p>
      <p className="small num" style={{ marginTop: 6 }}>
        Sudah terbit: {SECTIONS.map((s) => `${s} ${data.live[s]}`).join(", ")}
      </p>
      <div className="actions">
        {SECTIONS.map((s) => (
          <button key={s} className="btn btn-line" disabled={busy !== null} onClick={() => send(s, { section: s })}>
            {busy === s ? `Menyusun ${s}…` : `Buat 5 soal ${s}`}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {busy && busy.length === 3 ? <p className="small muted" style={{ marginTop: 10 }}>Biasanya 1 sampai 2 menit. Biarkan halaman ini terbuka.</p> : null}
        {note ? <p style={{ marginTop: 10 }}>{note}</p> : null}
        {error ? <p className="error">{error}</p> : null}
      </div>
      {data.drafts.length ? (
        <ul className="rows" style={{ marginTop: 24 }}>
          {data.drafts.map((d) => (
            <li key={d.id}>
              <div className="tag">{d.section} · {d.topic}</div>
              <h3 style={{ whiteSpace: "pre-wrap" }}>{d.prompt}</h3>
              <ul className="reasons">
                {d.choices.map((c) => (
                  <li key={c.id} style={c.score === 5 ? { fontWeight: 700 } : undefined}>
                    {c.text} <span className="small muted num">({c.score})</span>
                  </li>
                ))}
              </ul>
              <p className="small muted">{d.explain}</p>
              <p className="small" style={{ color: d.checkOk ? "var(--ok)" : "var(--bad)", fontWeight: 600 }}>
                Uji ulang: {d.checkNote}
              </p>
              {d.sources.length ? (
                <p className="small">
                  Ide topik: {d.sources.map((url, i) => <span key={url}>{i ? ", " : ""}<a href={url} target="_blank" rel="noreferrer">{new URL(url).hostname.replace("www.", "")}</a></span>)}
                </p>
              ) : null}
              <div className="actions">
                <button className="btn" disabled={busy !== null} onClick={() => send(d.id, { id: d.id, status: "approved" })}>Setujui</button>
                <button className="btn btn-line" disabled={busy !== null} onClick={() => send(d.id, { id: d.id, status: "rejected" })}>Tolak</button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
