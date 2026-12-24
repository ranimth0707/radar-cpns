import type { Question } from "./questions.ts";

export type Section = Question["section"];
export type Draft = { topic: string; prompt: string; choices: { text: string; score: number }[]; explain: string };

function normal(text: string): string[] {
  return text.toLowerCase().replace(/https?:\/\/\S+/g, " ").split(/[^a-z0-9]+/).filter(Boolean);
}

/** Delapan kata berurutan yang sama berarti kalimatnya disalin, bukan sekadar satu topik. */
export function copiesFrom(text: string, posts: string[], run = 8): boolean {
  const words = normal(text);
  const pool = posts.map((post) => ` ${normal(post).join(" ")} `);
  for (let i = 0; i + run <= words.length; i++) {
    const piece = ` ${words.slice(i, i + run).join(" ")} `;
    if (pool.some((post) => post.includes(piece))) return true;
  }
  return false;
}

/** Mengembalikan soal yang rapi, atau alasan penolakan yang bisa dipakai AI untuk memperbaiki. */
export function parseDraft(section: Section, raw: unknown, posts: string[]): { draft: Draft } | { error: string } {
  const input = (raw ?? {}) as Record<string, unknown>;
  const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
  const topic = text(input.topik, 120);
  const prompt = text(input.soal, 1200);
  const explain = text(input.pembahasan, 800);
  if (!topic || prompt.length < 15 || explain.length < 15) return { error: "topik, soal, dan pembahasan wajib diisi." };

  const list = Array.isArray(input.pilihan) ? input.pilihan : [];
  const choices = list.map((item) => {
    const choice = (item ?? {}) as Record<string, unknown>;
    return { text: text(choice.teks, 300), score: Number(choice.skor) };
  });
  if (choices.length !== 5 || choices.some((c) => !c.text)) return { error: "Harus ada tepat 5 pilihan yang terisi." };
  if (new Set(choices.map((c) => c.text.toLowerCase())).size !== 5) return { error: "Ada pilihan yang sama." };

  const scores = choices.map((c) => c.score).sort((a, b) => a - b).join(",");
  if (section === "TKP" ? scores !== "1,2,3,4,5" : scores !== "0,0,0,0,5") {
    return {
      error: section === "TKP" ? "Skor TKP harus 1, 2, 3, 4, 5, masing-masing sekali." : "Harus tepat satu pilihan berskor 5, lainnya 0.",
    };
  }
  if (/\b(?:pilihan|opsi|jawaban|skor)\s+(?:[a-e1-5]|pertama|kedua|ketiga|keempat|kelima|terakhir)\b(?![.,]?\d)/i.test(explain)) {
    return { error: "Pembahasan jangan menyebut huruf, nomor, urutan, atau skor pilihan, karena urutannya diacak. Sebut isi sikap atau jawabannya." };
  }
  if (copiesFrom(prompt, posts)) return { error: "Soal terlalu mirip dengan unggahan. Tulis soal baru dengan kalimat sendiri." };
  return { draft: { topic, prompt, choices, explain } };
}

export function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Membandingkan jawaban penguji yang tidak melihat kunci. */
export function readCheck(reply: string | null, choices: { score: number }[]): { ok: boolean; note: string } {
  if (!reply) return { ok: false, note: "Belum sempat diuji ulang." };
  try {
    const json = JSON.parse(reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1)) as { jawaban?: string; masalah?: string };
    const index = "ABCDE".indexOf((json.jawaban ?? "").trim().toUpperCase().slice(0, 1) || "?");
    const issue = (json.masalah ?? "").trim().slice(0, 300);
    if (choices[index]?.score !== 5) return { ok: false, note: `Penguji memilih jawaban lain.${issue ? ` ${issue}` : ""}` };
    return issue ? { ok: false, note: issue } : { ok: true, note: "Penguji memilih jawaban yang sama." };
  } catch {
    return { ok: false, note: "Hasil uji ulang tidak terbaca." };
  }
}
