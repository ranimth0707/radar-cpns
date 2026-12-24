import { findSimilarAnswer, rememberAnswer } from "./answer-cache";
import { consumeQuota, mindcaseSpendAllowed, quotaBucket, quotaMessage, readQuota, type Quota } from "./credits";
import { sha256 } from "./crypto";
import { faqAsk, matchFaq } from "./faq";
import { completeAnswer } from "./llm";
import { mindcaseLive, rowsToEvidence, tryMindcase } from "./mindcase";
import { mockSearch } from "./mock";
import { plainExcerpt } from "./sources";
import { AI_RULES, scheduleBrief } from "./timeline";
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
  const lines = evidence.slice(0, 4).map((e) => `• ${plainExcerpt(e.excerpt) || e.title}`);
  return `Ini yang ketemu dari sumber yang bisa dibuka, buat pertanyaan “${question}”:\n\n${lines.join("\n")}\n\nBuka tautan di bawah sebelum dipakai. Kalau beda dengan pengumuman instansimu, yang menang tetap pengumuman resmi.`;
}

function withQuota(result: AskResult, quota: Quota): AskResult {
  return { ...result, quotaRemaining: quota.remaining, quotaLimit: quota.limit, quotaBonus: quota.bonus };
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
  const quota = await readQuota(bucket, ctx.userId);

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
      quota,
    );
  }

  const faq = matchFaq("ask", clean);
  if (faq) return withQuota(faqAsk(faq), quota);

  const similar = await findSimilarAnswer<AskResult>("ask-v2", clean);
  if (similar) {
    return withQuota(
      { ...similar.payload, cached: true, estimatedUsd: 0, reused: "mirip" },
      quota,
    );
  }

  if (quota.remaining + quota.bonus <= 0) {
    return {
      error: quotaMessage("tanya", signedIn),
      status: 429,
      quotaRemaining: 0,
      quotaLimit: quota.limit,
    };
  }

  const spent = await consumeQuota(bucket, ctx.userId);
  const canSpend = await mindcaseSpendAllowed();
  if (!canSpend) {
    const note = mindcaseLive()
      ? "Pencarian baru sedang dijeda. Jawaban ini dari arsip sumber yang sudah ada."
      : "Pencarian langsung belum aktif. Jawaban ini dari arsip sumber yang sudah disiapkan.";
    const fallback = await fallbackAnswer(clean, note);
    await rememberAnswer("ask-v2", clean, fallback);
    return withQuota(fallback, spent);
  }
  const key = sha256(clean.toLowerCase());
  const steps = await Promise.all([
    tryMindcase(
      "web/search",
      {
        query: [`${clean} CPNS`],
        maxResults: 4,
        country: "id",
        includeDomains: ["bkn.go.id", "sscasn.bkn.go.id", "menpan.go.id"],
      },
      `ask-official:${key}`,
      60 * 60 * 24 * 3,
      0.004,
    ),
    tryMindcase(
      "web/search",
      { query: [`${clean} CPNS 2026`], maxResults: 5, country: "id" },
      `ask-search:${key}`,
      60 * 60 * 24 * 3,
      0.005,
    ),
  ]);
  const usd = steps.reduce((sum, step) => sum + step.usd, 0);
  const cached = steps.every((step) => step.cached);
  const complete = steps.every((step) => !step.failed);
  const evidence: Evidence[] = steps.flatMap((step) => rowsToEvidence(step.rows, "web"));

  const seen = new Set<string>();
  const unique = evidence.filter((e) => {
    if (seen.has(e.url)) return false;
    seen.add(e.url);
    return true;
  }).slice(0, 8);

  if (!unique.length) {
    return withQuota(
      await fallbackAnswer(clean, "Pencarian langsung tidak membawa sumber baru. Ini yang ada di arsip."),
      spent,
    );
  }

  const llm = await completeAnswer(
    "Kamu asisten CPNS. Bahasa Indonesia santai dan jelas. Jawab hanya dari bukti. Kalau bukti kurang, bilang belum terverifikasi. Jangan mengaku situs resmi BKN. Jangan minta NIK, KK, atau foto dokumen. " + AI_RULES,
    `${scheduleBrief()}\n\nPertanyaan: ${clean}\n\nBukti:\n${unique.map((e) => `- ${e.title} | ${e.url} | ${e.excerpt}`).join("\n")}\n\nJawab 1 paragraf pendek plus poin penting. Jangan tulis URL di jawaban; sumber ditampilkan terpisah.`,
  );

  const result: AskResult = {
    answer: llm || draftFromEvidence(clean, unique),
    evidence: unique,
    mode: "live",
    cached,
    estimatedUsd: Number(usd.toFixed(4)),
    usedLlm: Boolean(llm),
  };
  if (complete) await rememberAnswer("ask-v2", clean, result);
  return withQuota(result, spent);
}
