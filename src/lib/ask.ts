import { findSimilarAnswer, rememberAnswer } from "./answer-cache";
import { consumeQuota, mindcaseSpendAllowed, quotaBucket, quotaMessage, readQuota } from "./credits";
import { sha256 } from "./crypto";
import { faqAsk, matchFaq } from "./faq";
import { completeAnswer } from "./llm";
import { mindcaseLive, rowsToEvidence, runMindcase } from "./mindcase";
import { mockSearch } from "./mock";
import type { AskResult, Evidence } from "./types";

export type AskContext = {
  userId: string | null;
  visitorId: string | null;
  ip: string;
};

function draftFromEvidence(question: string, evidence: Evidence[]): string {
  if (!evidence.length) {
    return "Aku belum nemu sumber yang cukup buat pertanyaan ini. Coba sebut instansi, tahun, atau tahap seleksinya, lalu cek lagi di sscasn.bkn.go.id.";
  }
  const lines = evidence.slice(0, 4).map((e) => `• ${e.excerpt || e.title}`);
  return `Ini yang ketemu dari sumber yang bisa dibuka, buat pertanyaan “${question}”:\n\n${lines.join("\n")}\n\nBuka tautan di bawah sebelum dipakai. Kalau beda dengan pengumuman instansimu, yang menang tetap pengumuman resmi.`;
}

function withQuota(result: AskResult, remaining: number, limit: number): AskResult {
  return { ...result, quotaRemaining: remaining, quotaLimit: limit };
}

async function fallbackAnswer(question: string, note: string): Promise<AskResult> {
  const faq = matchFaq("ask", question, 0.5);
  if (faq) {
    const result = faqAsk(faq);
    return { ...result, answer: `${note}\n\n${result.answer}`, reused: "faq" };
  }
  const evidence = mockSearch(question);
  return {
    answer: `${note}\n\n${draftFromEvidence(question, evidence)}`,
    evidence,
    mode: "contoh",
    cached: true,
    estimatedUsd: 0,
    usedLlm: false,
    reused: "arsip",
  };
}

export async function askCpns(
  question: string,
  ctx: AskContext,
): Promise<AskResult | { error: string; status: number; quotaRemaining: number; quotaLimit: number }> {
  const clean = question.trim().slice(0, 1000);
  const signedIn = Boolean(ctx.userId);
  const bucket = quotaBucket("tanya", ctx.userId, ctx.visitorId, ctx.ip);
  const quota = await readQuota(bucket, signedIn);

  if (clean.length < 6) {
    return withQuota(
      {
        answer: "Tulis pertanyaannya dulu, misalnya soal sanggah, passing grade, atau syarat dokumen.",
        evidence: [],
        mode: mindcaseLive() ? "live" : "contoh",
        cached: false,
        estimatedUsd: 0,
        usedLlm: false,
      },
      quota.remaining,
      quota.limit,
    );
  }

  const faq = matchFaq("ask", clean);
  if (faq) return withQuota(faqAsk(faq), quota.remaining, quota.limit);

  const similar = await findSimilarAnswer<AskResult>("ask", clean);
  if (similar) {
    return withQuota(
      { ...similar.payload, cached: true, estimatedUsd: 0, reused: "mirip" },
      quota.remaining,
      quota.limit,
    );
  }

  if (quota.remaining <= 0) {
    return {
      error: quotaMessage("tanya", signedIn),
      status: 429,
      quotaRemaining: 0,
      quotaLimit: quota.limit,
    };
  }

  const spent = await consumeQuota(bucket, signedIn);
  const canSpend = await mindcaseSpendAllowed();
  if (!canSpend) {
    const note = mindcaseLive()
      ? "Pencarian baru sedang dijeda supaya kredit tidak habis. Ini jawaban dari FAQ atau arsip yang sudah ada."
      : "Mode contoh: kunci Mindcase belum terpasang, jadi jawaban memakai FAQ dan cuplikan sumber yang sudah disiapkan.";
    const fallback = await fallbackAnswer(clean, note);
    await rememberAnswer("ask", clean, fallback);
    return withQuota(fallback, spent.remaining, spent.limit);
  }
  let usd = 0;
  let cached = true;
  const evidence: Evidence[] = [];

  const search = await runMindcase(
    "web/search",
    { query: [`${clean} CPNS 2026`], maxResults: 5, country: "id" },
    `ask-search:${sha256(clean.toLowerCase())}`,
    60 * 60 * 24 * 3,
    0.005,
  );
  usd += search.usd;
  cached = cached && search.cached;
  evidence.push(...rowsToEvidence(search.rows, "web"));

  if (evidence.filter((e) => e.kind === "resmi").length === 0) {
    const official = await runMindcase(
      "web/search",
      {
        query: [`${clean} CPNS`],
        maxResults: 4,
        country: "id",
        includeDomains: ["bkn.go.id", "sscasn.bkn.go.id", "menpan.go.id"],
      },
      `ask-official:${sha256(clean.toLowerCase())}`,
      60 * 60 * 24 * 3,
      0.004,
    );
    usd += official.usd;
    cached = cached && official.cached;
    evidence.push(...rowsToEvidence(official.rows, "resmi"));
  }

  const top = evidence.filter((e) => e.kind === "resmi" || e.kind === "berita").slice(0, 1);
  if (top.length) {
    const scraped = await runMindcase(
      "web/scrape",
      { urls: top.map((e) => e.url) },
      `ask-scrape:${sha256(top.map((e) => e.url).join("|"))}`,
      60 * 60 * 24 * 7,
      0.0025,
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

  if (!unique.length) {
    return withQuota(
      await fallbackAnswer(clean, "Pencarian langsung tidak membawa sumber baru. Ini yang ada di arsip."),
      spent.remaining,
      spent.limit,
    );
  }

  const llm = await completeAnswer(
    "Kamu asisten CPNS. Bahasa Indonesia santai dan jelas. Jawab hanya dari bukti. Kalau bukti kurang, bilang belum terverifikasi. Jangan mengaku situs resmi BKN. Jangan minta NIK, KK, atau foto dokumen.",
    `Pertanyaan: ${clean}\n\nBukti:\n${unique.map((e) => `- ${e.title} | ${e.url} | ${e.excerpt}`).join("\n")}\n\nJawab 1 paragraf pendek plus poin penting. Jangan tulis URL di jawaban; sumber ditampilkan terpisah.`,
  );

  const result: AskResult = {
    answer: llm || draftFromEvidence(clean, unique),
    evidence: unique,
    mode: "live",
    cached,
    estimatedUsd: Number(usd.toFixed(4)),
    usedLlm: Boolean(llm),
  };
  await rememberAnswer("ask", clean, result);
  return withQuota(result, spent.remaining, spent.limit);
}
