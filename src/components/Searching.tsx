"use client";

import { useEffect, useState } from "react";

/** Status tunggu: pertanyaan tetap terlihat, waktu berjalan, tanpa persentase karangan. */
export function Searching({ label, text, detail }: { label: string; text: string; detail: string }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSeconds((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <section className="searching">
      <p className="label">{label}</p>
      <blockquote className="quoted">{text}</blockquote>
      <div className="scan" aria-hidden><i /><i /><i /><i /><i /></div>
      <p role="status"><strong>{detail}</strong></p>
      <p className="small muted num" aria-hidden>
        {seconds < 25 ? `${seconds} detik. Biasanya selesai dalam 5 sampai 20 detik.` : `${seconds} detik. Sumbernya sedang lambat, tunggu sebentar lagi.`}
      </p>
    </section>
  );
}
