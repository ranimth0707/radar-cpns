import { sha256 } from "./crypto";
import { completeAnswer } from "./llm";
import { mindcaseLive, rowsToEvidence, runMindcase } from "./mindcase";
import { mockSearch } from "./mock";
import type { AskResult, Evidence } from "./types";

function draftFromEvidence(question: string, evidence: Evidence[]): string {
  if (!evidence.length) {
    return "Aku belum nemu sumber yang cukup buat pertanyaan ini. Coba sebut instansi, tahun, atau tahap seleksinya, lalu cek lagi di sscasn.bkn.go.id.";
  }
  const lines = evidence.slice(0, 4).map((e) => `• ${e.excerpt || e.title}`);
  return `Ini yang ketemu dari sumber yang bisa dibuka, buat pertanyaan “${question}”:\n\n${lines.join("\n")}\n\nBuka tautan di bawah sebelum dipakai. Kalau beda dengan pengumuman instansimu, yang menang tetap pengumuman resmi.`;
}

export async function askCpns(question: string): Promise<AskResult> {
  const clean = question.trim().slice(0, 1000);
  if (clean.length < 6) {
    return {
      answer: "Tulis pertanyaannya dulu, misalnya soal sanggah, passing grade, atau syarat dokumen.",
      evidence: [],
      mode: mindcaseLive() ? "live" : "contoh",
      cached: false,
      estimatedUsd: 0,
      usedLlm: false,
    };
  }

  if (!mindcaseLive()) {
    const evidence = mockSearch(clean);
    const llm = await completeAnswer(
      "Kamu teman belajar CPNS. Bahasa Indonesia santai. Jawab hanya dari bukti. Sertakan bahwa ini bukan situs resmi BKN.",
      `Pertanyaan: ${clean}\n\nBukti:\n${evidence.map((e) => `- ${e.title} (${e.url}): ${e.excerpt}`).join("\n")}`,
    );
    return {
      answer: llm || draftFromEvidence(clean, evidence),
      evidence,
      mode: "contoh",
      cached: false,
      estimatedUsd: 0,
      usedLlm: Boolean(llm),
    };
  }

  let usd = 0;
  let cached = true;
  const evidence: Evidence[] = [];

  const search = await runMindcase(
    "web/search",
    { query: [`${clean} CPNS 2026`, `${clean} site:bkn.go.id OR site:menpan.go.id`], maxResults: 5, country: "id" },
    `ask-search:${sha256(clean)}`,
    60 * 60 * 12,
    0.01,
  );
  usd += search.usd;
  cached = cached && search.cached;
  evidence.push(...rowsToEvidence(search.rows, "web"));

  const google = await runMindcase(
    "google/search",
    { queries: `${clean} CPNS 2026`, maxPages: 1, country: "id", searchLanguage: "id" },
    `ask-google:${sha256(clean)}`,
    60 * 60 * 12,
    0.01,
  );
  usd += google.usd;
  cached = cached && google.cached;
  evidence.push(...rowsToEvidence(google.rows, "Google"));

  const official = evidence.filter((e) => e.kind === "resmi" || e.kind === "berita").slice(0, 2);
  if (official.length) {
    const scraped = await runMindcase(
      "web/scrape",
      { urls: official.map((e) => e.url) },
      `ask-scrape:${sha256(official.map((e) => e.url).join("|"))}`,
      60 * 60 * 24,
      0.005,
    );
    usd += scraped.usd;
    cached = cached && scraped.cached;
    const scrapedEvidence = rowsToEvidence(scraped.rows, "halaman");
    for (const item of scrapedEvidence) {
      const idx = evidence.findIndex((e) => e.url === item.url);
      if (idx >= 0 && item.excerpt) evidence[idx] = { ...evidence[idx], excerpt: item.excerpt };
      else evidence.push(item);
    }
  }

  const seen = new Set<string>();
  const unique = evidence.filter((e) => {
    if (seen.has(e.url)) return false;
    seen.add(e.url);
    return true;
  }).slice(0, 8);

  const llm = await completeAnswer(
    "Kamu asisten CPNS. Bahasa Indonesia santai dan jelas. Jawab hanya dari bukti. Kalau bukti kurang, bilang belum terverifikasi. Jangan mengaku situs resmi BKN. Jangan minta NIK, KK, atau foto dokumen.",
    `Pertanyaan: ${clean}\n\nBukti:\n${unique.map((e) => `- ${e.title} | ${e.url} | ${e.excerpt}`).join("\n")}\n\nJawab 1 paragraf pendek plus poin penting. Jangan tulis URL di jawaban; sumber ditampilkan terpisah.`,
  );

  return {
    answer: llm || draftFromEvidence(clean, unique),
    evidence: unique,
    mode: "live",
    cached,
    estimatedUsd: Number(usd.toFixed(4)),
    usedLlm: Boolean(llm),
  };
}
