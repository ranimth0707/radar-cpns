"use client";

import { useEffect, useState } from "react";

type Summary = { code: string; credits: number; joined: number; rewarded: number; bonus: number; max: number };

export function InviteFriends() {
  const [data, setData] = useState<Summary | null>(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    fetch("/api/ajak").then((r) => (r.ok ? r.json() : null)).then(setData).catch(() => undefined);
  }, []);

  if (!data) return null;
  const link = `${window.location.origin}/daftar?ref=${data.code}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setNote("Tautan disalin.");
    } catch {
      setNote("Tidak bisa menyalin otomatis. Tekan lama tautannya untuk menyalin.");
    }
  }

  const message = `Cek hoaks CPNS dan latihan SKD gratis di Bekal CPNS: ${link}`;

  return (
    <section className="block">
      <h2>Ajak teman, dapat {data.bonus} kredit</h2>
      <ol className="steps">
        <li><strong>Kirim tautanmu</strong><span className="muted">Bisa ke maksimal {data.max} teman.</span></li>
        <li><strong>Temanmu daftar dan menyelesaikan satu latihan</strong><span className="muted">Harus lewat tautan ini.</span></li>
        <li><strong>Kalian berdua dapat {data.bonus} kredit</strong><span className="muted">Dipakai untuk cek atau tanya setelah kuota harian habis.</span></li>
      </ol>
      <div className="form">
        <label htmlFor="tautan">Tautan ajakanmu</label>
        <input id="tautan" className="field" readOnly value={link} onFocus={(e) => e.target.select()} />
        <div className="actions">
          <a className="btn" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">Kirim lewat WhatsApp</a>
          <button type="button" className="btn btn-line" onClick={copy}>Salin tautan</button>
          {note ? <span className="small muted" role="status">{note}</span> : null}
        </div>
      </div>
      <dl className="stats num">
        <div><dt>Kredit bonusmu</dt><dd>{data.credits}</dd></div>
        <div><dt>Teman daftar</dt><dd>{data.joined}</dd></div>
        <div><dt>Selesai latihan</dt><dd>{data.rewarded}</dd></div>
      </dl>
    </section>
  );
}
