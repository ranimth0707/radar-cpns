"use client";

import { useEffect, useState } from "react";
import { countdownTarget, formatRange, nextStage, stageStatus, STAGES, TIMELINE_SOURCES } from "@/lib/timeline";

function remaining(target: Date, now: Date): string {
  const minutes = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 60_000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days > 0) return `${days} hari ${hours} jam`;
  if (hours > 0) return `${hours} jam ${minutes % 60} menit`;
  return `${minutes} menit`;
}

function useStage() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  const stage = nextStage(now);
  const running = stage ? stageStatus(stage, now) === "berjalan" : false;
  return { now, stage, verb: running ? "berakhir" : "dimulai" };
}

/** Versi satu baris untuk layar kecil, supaya tenggat terlihat tanpa menggulir. */
export function CountdownStrip() {
  const { now, stage, verb } = useStage();
  if (!stage) return null;
  return (
    <a className="strip" href="#jadwal">
      <span>{stage.title} {verb}</span>
      <strong className="num" suppressHydrationWarning>{remaining(countdownTarget(stage, now), now)} lagi</strong>
    </a>
  );
}

/** Blok tenggat di layar lebar: satu angka besar dan dua tahap sesudahnya. */
export function Countdown() {
  const { now, stage, verb } = useStage();
  if (!stage) return null;
  const later = STAGES.slice(STAGES.indexOf(stage) + 1, STAGES.indexOf(stage) + 3);
  return (
    <section className="deadline">
      <h2>{stage.title} {verb} dalam</h2>
      <p className="left num" suppressHydrationWarning>{remaining(countdownTarget(stage, now), now)}</p>
      <p className="small">{stage.note}</p>
      <ol className="later">
        {later.map((item) => (
          <li key={item.id}>{item.title}<span className="num">{formatRange(item.start, item.end)}</span></li>
        ))}
      </ol>
    </section>
  );
}

export function Schedule() {
  const { now } = useStage();
  return (
    <section id="jadwal">
      <h2>Jadwal seleksi</h2>
      <ol className="stages">
        {STAGES.map((item) => (
          <li key={item.id} data-status={stageStatus(item, now)}>
            {item.title}
            <span className="num">{formatRange(item.start, item.end)}</span>
          </li>
        ))}
      </ol>
      <p className="small muted">
        Jadwal bisa berubah. Sumber:{" "}
        {TIMELINE_SOURCES.map((s, i) => (
          <span key={s.url}>
            {i > 0 ? "; " : ""}
            <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>
          </span>
        ))}
      </p>
    </section>
  );
}
