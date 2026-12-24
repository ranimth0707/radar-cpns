import { findExactAnswer, rememberAnswer } from "./answer-cache";
import { consumeQuota, mindcaseSpendAllowed, quotaBucket, quotaMessage, readQuota } from "./credits";
import { sha256 } from "./crypto";
import { faqCheck, matchCheckFaq } from "./faq";
import { completeAnswer } from "./llm";
import { mindcaseLive, rowsToEvidence, tryMindcase } from "./mindcase";
import { mockSearch } from "./mock";
import { extractUrls } from "./sources";
import { AI_RULES, scheduleBrief } from "./timeline";
import type { CheckResult, Evidence, Verdict } from "./types";
import type { AskContext } from "./ask";
import { decide, isScam } from "./verdict.ts";

function summarize(verdict: Verdict, claim: string, evidence: Evidence[]): string {
  const top = evidence[0];
  if (verdict === "Kemungkinan hoaks/penipuan") {
    return "Jangan ditransfer dan jangan kirim data pribadi. Cek statusmu hanya di akun SSCASN. Kalau ada yang janji meloloskan, itu pola penipuan yang berulang tiap musim CPNS.";
  }
  if (verdict === "Terverifikasi resmi") {
    return top
      ? `Klaim ini nyambung dengan sumber yang bisa dibuka. Mulai dari: ${top.title}. Tetap cocokkan tanggal dan syarat di portal resmi sebelum bertindak.`
      : "Ada sumber resmi atau berita yang mendukung. Tetap buka tautannya sendiri.";
  }
  return `Belum ada sumber resmi yang cukup jelas untuk klaim ini. Jangan sebar dulu. Cari pengumuman di sscasn.bkn.go.id atau situs instansi, lalu bandingkan dengan teks aslinya: “${claim.slice(0, 140)}”.`;
}

function localCheck(claim: string, note: string): CheckResult {
  const faq = matchCheckFaq(claim);
  if (faq) {
    const result = faqCheck(faq);
    return { ...result, reasons: [note, ...result.reasons] };
  }
  const evidence = mockSearch(claim);
  const decided = decide(claim, evidence);
  return {
    verdict: decided.verdict,
    summary: summarize(decided.verdict, claim, evidence),
    reasons: [note, ...decided.reasons],
    evidence,
    mode: "contoh",
    cached: true,
    estimatedUsd: 0,
    reused: "arsip",
  };
}

async function gatherLive(claim: string): Promise<{ evidence: Evidence[]; usd: number; cached: boolean; complete: boolean }> {
  const urls = extractUrls(claim);
  const query = claim.replace(/https?:\/\/\S+/g, " ").replace(/\s+/g, " ").trim().slice(0, 160) || "CPNS 2026";
  // Membuka halaman penuh itu lambat, jadi hanya untuk tautan yang ditempel pengguna.
  const steps = await Promise.all([
    urls.length
      ? tryMindcase("web/scrape", { urls: urls.slice(0, 1) }, `scrape:${sha256(urls[0])}`, 60 * 60 * 24 * 7, 0.0025)
      : null,
    tryMindcase(
      "web/search",
      { query: [`${query} CPNS`], maxResults: 5, country: "id" },
      `search:${sha256(query.toLowerCase())}`,
      60 * 60 * 24 * 3,
      0.005,
    ),
    tryMindcase(
      "google/news",
      { query: `${query} CPNS`, maxResults: 3, timeframe: "1y", region_language: "ID:id" },
      `news:${sha256(query.toLowerCase())}`,
      60 * 60 * 24,
      0.006,
    ),
  ]);
  const done = steps.filter((step) => step !== null);
  const evidence = done.flatMap((step) => rowsToEvidence(step.rows, "web"));

  const seen = new Set<string>();
  return {
    evidence: evidence.filter((e) => {
      if (seen.has(e.url)) return false;
      seen.add(e.url);
      return true;
    }).slice(0, 8),
    usd: done.reduce((sum, step) => sum + step.usd, 0),
    cached: done.every((step) => step.cached),
    complete: done.every((step) => !step.failed),
  };
}

export async function checkClaim(
  claim: string,
  ctx: AskContext,
): Promise<CheckResult | { error: string; status: number; quotaRemaining: number; quotaLimit: number }> {
  const clean = claim.trim().slice(0, 4000);
  const signedIn = Boolean(ctx.userId);
  const bucket = quotaBucket("cek", ctx.userId, ctx.visitorId, ctx.ip);
  const quota = await readQuota(bucket, ctx.userId);
  const stamp = (result: CheckResult): CheckResult => ({
    ...result,
    quotaRemaining: quota.remaining,
    quotaLimit: quota.limit,
    quotaBonus: quota.bonus,
  });

  if (clean.length < 8) {
    return stamp({
      verdict: "Belum terverifikasi",
      summary: "Tempel dulu pesan atau tautannya. Minimal beberapa kata biar bisa dicari.",
      reasons: ["Teks terlalu pendek."],
      evidence: [],
      mode: mindcaseLive() ? "live" : "contoh",
      cached: false,
      estimatedUsd: 0,
    });
  }

  if (isScam(clean)) {
    return stamp(localCheck(clean, "Isinya cocok dengan pola penipuan yang sudah dikenal."));
  }

  const faq = matchCheckFaq(clean);
  if (faq) return stamp(faqCheck(faq));

  // Beda satu tanggal atau kata bisa membalik vonis, jadi hanya teks yang sama yang dipakai ulang.
  // Tautan dibuang saat normalisasi, jadi klaim bertautan tidak disimpan.
  const reusable = extractUrls(clean).length === 0;
  const similar = reusable ? await findExactAnswer<CheckResult>("cek-v3", clean) : null;
  if (similar) {
    return stamp({ ...similar.payload, cached: true, estimatedUsd: 0, reused: "mirip" });
  }

  if (quota.remaining + quota.bonus <= 0) {
    return {
      error: quotaMessage("cek", signedIn),
      status: 429,
      quotaRemaining: 0,
      quotaLimit: quota.limit,
    };
  }

  const spent = await consumeQuota(bucket, ctx.userId);
  const canSpend = await mindcaseSpendAllowed();
  if (!canSpend) {
    const note = mindcaseLive()
      ? "Pencarian baru sedang dijeda. Hasil ini dari arsip sumber yang sudah ada."
      : "Pencarian langsung belum aktif. Hasil ini dari arsip sumber yang sudah disiapkan.";
    const fallback = {
      ...localCheck(clean, note),
      quotaRemaining: spent.remaining,
      quotaLimit: spent.limit,
      quotaBonus: spent.bonus,
    };
    if (reusable) await rememberAnswer("cek-v3", clean, fallback);
    return fallback;
  }
  const live = await gatherLive(clean);
  if (!live.evidence.length) {
    return {
      ...localCheck(clean, "Pencarian langsung tidak membawa sumber baru. Ini vonis dari arsip."),
      quotaRemaining: spent.remaining,
      quotaLimit: spent.limit,
      quotaBonus: spent.bonus,
    };
  }

  const decided = decide(clean, live.evidence);
  let summary = summarize(decided.verdict, clean, live.evidence);
  const llm = await completeAnswer(
    "Kamu asisten cek info CPNS. Jawab bahasa Indonesia santai. Jangan mengarang. Pakai hanya bukti yang diberikan. Jangan bilang situs ini resmi BKN. " + AI_RULES,
    `${scheduleBrief()}\n\nKlaim:\n${clean}\n\nVonis awal: ${decided.verdict}\n\nBukti:\n${live.evidence
      .map((e) => `- ${e.title} (${e.url}): ${e.excerpt}`)
      .join("\n")}\n\nTulis 2-3 kalimat ringkas. Sebut kalau bukti kurang.`,
  );
  if (llm) summary = llm;
  const result: CheckResult = {
    verdict: decided.verdict,
    summary,
    reasons: decided.reasons,
    evidence: live.evidence,
    mode: "live",
    cached: live.cached,
    estimatedUsd: Number(live.usd.toFixed(4)),
    quotaRemaining: spent.remaining,
    quotaLimit: spent.limit,
    quotaBonus: spent.bonus,
  };
  if (reusable && live.complete) await rememberAnswer("cek-v3", clean, result);
  return result;
}
