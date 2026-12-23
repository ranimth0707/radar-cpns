"use client";

import { useEffect, useState } from "react";
import { nextStage, stageStatus, STAGES, TIMELINE_SOURCES } from "@/lib/timeline";

function parts(target: Date, now: Date) {
  const diff = Math.max(0, target.getTime() - now.getTime());
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  return { days, hours, minutes };
}

export function Countdown() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  const stage = nextStage(now);
  if (!stage) return null;
  const status = stageStatus(stage, now);
  const target = new Date(`${status === "berjalan" ? stage.end : stage.start}T00:00:00+07:00`);
  const left = parts(target, now);

  return (
    <section className="card" style={{ marginTop: 16 }}>
      <div className="pill">{status === "berjalan" ? "Sedang berjalan" : "Berikutnya"}</div>
      <h2 style={{ margin: "10px 0 4px", fontSize: 22 }}>{stage.title}</h2>
      <p className="muted" style={{ marginTop: 0 }}>{stage.note}</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginTop: 8 }}>
        {[
          [left.days, "hari"],
          [left.hours, "jam"],
          [left.minutes, "menit"],
        ].map(([value, label]) => (
          <div key={String(label)} style={{ background: "#f3faf7", borderRadius: 16, padding: 12, textAlign: "center" }}>
            <div style={{ fontSize: 28, fontWeight: 800 }}>{value}</div>
            <div className="muted" style={{ fontSize: 12 }}>{label}</div>
          </div>
        ))}
      </div>
      <ol style={{ paddingLeft: 18, marginBottom: 8 }}>
        {STAGES.map((item) => (
          <li key={item.id} style={{ margin: "6px 0", color: stageStatus(item, now) === "selesai" ? "var(--muted)" : "var(--ink)" }}>
            <strong>{item.title}</strong>
            <span className="muted"> · {item.start} s.d. {item.end}</span>
          </li>
        ))}
      </ol>
      <p className="disclaimer">
        Jadwal bisa berubah. Sumber:{" "}
        {TIMELINE_SOURCES.map((s, i) => (
          <span key={s.url}>
            {i > 0 ? " · " : ""}
            <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>
          </span>
        ))}
      </p>
    </section>
  );
}
