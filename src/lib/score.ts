import { PASSING } from "./timeline";
import { QUESTIONS, type Question } from "./questions";

export type AnswerMap = Record<string, string>;

function project(raw: number, maxRaw: number, maxScore: number): number {
  if (maxRaw <= 0) return 0;
  return Math.round((raw / maxRaw) * maxScore);
}

export function scoreAttempt(mode: "sample" | "full", answers: AnswerMap) {
  const set = mode === "sample" ? QUESTIONS.filter((q) => q.sample) : QUESTIONS;
  const bySection = (section: Question["section"]) => set.filter((q) => q.section === section);

  const twkQs = bySection("TWK");
  const tiuQs = bySection("TIU");
  const tkpQs = bySection("TKP");

  const rawTwk = twkQs.reduce((n, q) => n + (answers[q.id] && q.choices.find((c) => c.id === answers[q.id])?.score === 5 ? 5 : 0), 0);
  const rawTiu = tiuQs.reduce((n, q) => n + (answers[q.id] && q.choices.find((c) => c.id === answers[q.id])?.score === 5 ? 5 : 0), 0);
  const rawTkp = tkpQs.reduce((n, q) => {
    const choice = q.choices.find((c) => c.id === answers[q.id]);
    return n + (choice?.score ?? 0);
  }, 0);

  const twk = project(rawTwk, twkQs.length * 5, 150);
  const tiu = project(rawTiu, tiuQs.length * 5, 175);
  const tkp = project(rawTkp, tkpQs.length * 5, 225);

  const gaps = [
    { section: "TWK" as const, score: twk, pass: PASSING.twk, gap: PASSING.twk - twk },
    { section: "TIU" as const, score: tiu, pass: PASSING.tiu, gap: PASSING.tiu - tiu },
    { section: "TKP" as const, score: tkp, pass: PASSING.tkp, gap: PASSING.tkp - tkp },
  ];
  const weakest = [...gaps].sort((a, b) => b.gap - a.gap)[0];
  const passed = twk >= PASSING.twk && tiu >= PASSING.tiu && tkp >= PASSING.tkp;

  const review = set.map((q) => {
    const chosen = q.choices.find((c) => c.id === answers[q.id]);
    const best = [...q.choices].sort((a, b) => b.score - a.score)[0];
    return {
      id: q.id,
      section: q.section,
      prompt: q.prompt,
      chosen: chosen?.text ?? "Tidak dijawab",
      best: best.text,
      explain: q.explain,
      ok: q.section === "TKP" ? (chosen?.score ?? 0) >= 4 : chosen?.score === 5,
    };
  });

  return { twk, tiu, tkp, passed, weakest, gaps, review, totalQuestions: set.length };
}

export function studyPlan(weakest: "TWK" | "TIU" | "TKP", daysLeft: number) {
  const focus =
    weakest === "TIU"
      ? "TIU: deret, analogi, dan hitungan cepat. Target harian 20 soal plus koreksi."
      : weakest === "TWK"
        ? "TWK: Pancasila, UUD 1945, NKRI, dan bela negara. Baca ringkas, lalu uji dengan soal."
        : "TKP: latihan situasi pelayanan, integritas, dan kerja sama. Pilih jawaban paling dewasa, bukan paling aman-diam.";
  const weeks = Math.max(1, Math.ceil(daysLeft / 7));
  return {
    daysLeft,
    focus,
    blocks: [
      `Minggu ini: ${focus}`,
      `Sisa sekitar ${daysLeft} hari sampai SKD mulai, kira-kira ${weeks} minggu.`,
      "Selang-seling: 2 hari fokus titik lemah, 1 hari simulasi campur TWK-TIU-TKP.",
      "Seminggu sebelum SKD: ulang kesalahan lama, tidur cukup, jangan ganti sumber belajar mendadak.",
    ],
  };
}
