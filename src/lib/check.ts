import { findSimilarAnswer, rememberAnswer } from "./answer-cache";
import { consumeQuota, mindcaseSpendAllowed, quotaBucket, quotaMessage, readQuota } from "./credits";
import { sha256 } from "./crypto";
import { faqCheck, matchFaq } from "./faq";
import { completeAnswer } from "./llm";
import { mindcaseLive, rowsToEvidence, runMindcase } from "./mindcase";
import { mockSearch } from "./mock";
import { extractUrls } from "./sources";
import type { CheckResult, Evidence, Verdict } from "./types";
import type { AskContext } from "./ask";

const SCAM_PATTERNS = [
  /bayar/i,
  /transfer/i,
  /jaminan lolos/i,
  /orang dalam/i,
  /jalur khusus/i,
  /bocoran/i,
  /titip absen/i,
  /wa admin/i,
  /whatsapp admin/i,
  /biaya administrasi/i,
  /rekening/i,
];

function scamHits(text: string): boolean {
  return SCAM_PATTERNS.some((re) => re.test(text));
}

function overlapScore(claim: string, evidence: Evidence[]): number {
  const words = claim
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length > 4);
  if (!words.length) return 0;
  const hay = evidence.map((e) => `${e.title} ${e.excerpt}`.toLowerCase()).join(" ");
  const hits = words.filter((w) => hay.includes(w)).length;
  return hits / words.length;
}

function decide(claim: string, evidence: Evidence[]): { verdict: Verdict; reasons: string[] } {
  const reasons: string[] = [];
  const scam = scamHits(claim);
  const official = evidence.filter((e) => e.kind === "resmi");
  const news = evidence.filter((e) => e.kind === "berita");
  const score = overlapScore(claim, evidence.filter((e) => e.kind !== "lain"));

  if (scam) reasons.push("Ada kata yang sering muncul di modus penipuan CPNS, misalnya janji lolos atau minta bayar.");
  if (official.length) reasons.push(`Ketemu ${official.length} sumber resmi.`);
  if (news.length) reasons.push(`Ketemu ${news.length} liputan media yang bisa dicek.`);
  if (!evidence.length) reasons.push("Belum ketemu sumber yang bisa dibuka ulang.");

  if (scam && /bayar|transfer|rekening|jaminan lolos|orang dalam/i.test(claim)) {
    reasons.push("Pendaftaran dan kelulusan CPNS tidak lewat transfer ke perorangan.");
    return { verdict: "Kemungkinan hoaks/penipuan", reasons };
  }
  if ((official.length > 0 || news.length >= 2) && score >= 0.28) {
    reasons.push("Isi klaim cukup nyambung dengan sumber yang ketemu.");
    return { verdict: "Terverifikasi resmi", reasons };
  }
  reasons.push("Sumbernya belum cukup untuk bilang ini pasti benar atau pasti hoaks.");
  return { verdict: "Belum terverifikasi", reasons };
}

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
  const faq = matchFaq("cek", claim, 0.5);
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

async function gatherLive(claim: string): Promise<{ evidence: Evidence[]; usd: number; cached: boolean }> {
  const urls = extractUrls(claim);
  const query = claim.replace(/https?:\/\/\S+/g, " ").replace(/\s+/g, " ").trim().slice(0, 160) || "CPNS 2026";
  let usd = 0;
  let cached = true;
  const evidence: Evidence[] = [];

  const search = await runMindcase(
    "web/search",
    { query: [`${query} CPNS`], maxResults: 5, country: "id" },
    `search:${sha256(query.toLowerCase())}`,
    60 * 60 * 24 * 3,
    0.005,
  );
  usd += search.usd;
  cached = cached && search.cached;
  evidence.push(...rowsToEvidence(search.rows, "web"));

  const news = await runMindcase(
    "google/news",
    { query: `${query} CPNS`, maxResults: 3, timeframe: "1y", region_language: "ID:id" },
    `news:${sha256(query.toLowerCase())}`,
    60 * 60 * 24,
    0.006,
  );
  usd += news.usd;
  cached = cached && news.cached;
  evidence.push(...rowsToEvidence(news.rows, "berita"));

  const scrapeUrls = [...urls, ...evidence.filter((e) => e.kind === "resmi").map((e) => e.url)].slice(0, 1);
  if (scrapeUrls.length) {
    const scraped = await runMindcase(
      "web/scrape",
      { urls: scrapeUrls },
      `scrape:${sha256(scrapeUrls.join("|"))}`,
      60 * 60 * 24 * 7,
      0.0025,
    );
    usd += scraped.usd;
    cached = cached && scraped.cached;
    evidence.push(...rowsToEvidence(scraped.rows, "halaman"));
  }

  const seen = new Set<string>();
  return {
    evidence: evidence.filter((e) => {
      if (seen.has(e.url)) return false;
      seen.add(e.url);
      return true;
    }).slice(0, 8),
    usd,
    cached,
  };
}

export async function checkClaim(
  claim: string,
  ctx: AskContext,
): Promise<CheckResult | { error: string; status: number; quotaRemaining: number; quotaLimit: number }> {
  const clean = claim.trim().slice(0, 4000);
  const signedIn = Boolean(ctx.userId);
  const bucket = quotaBucket("cek", ctx.userId, ctx.visitorId, ctx.ip);
  const quota = await readQuota(bucket, signedIn);
  const stamp = (result: CheckResult): CheckResult => ({
    ...result,
    quotaRemaining: quota.remaining,
    quotaLimit: quota.limit,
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

  if (scamHits(clean) && /bayar|transfer|rekening|jaminan lolos|orang dalam/i.test(clean)) {
    const faq = matchFaq("cek", clean, 0.45);
    if (faq?.verdict === "Kemungkinan hoaks/penipuan") return stamp(faqCheck(faq));
    return stamp(localCheck(clean, "Pesan ini dicek dulu dari pola penipuan yang sudah dikenal, tanpa pencarian baru."));
  }

  const faq = matchFaq("cek", clean);
  if (faq) return stamp(faqCheck(faq));

  const similar = await findSimilarAnswer<CheckResult>("cek", clean);
  if (similar) {
    return stamp({ ...similar.payload, cached: true, estimatedUsd: 0, reused: "mirip" });
  }

  if (quota.remaining <= 0) {
    return {
      error: quotaMessage("cek", signedIn),
      status: 429,
      quotaRemaining: 0,
      quotaLimit: quota.limit,
    };
  }

  const spent = await consumeQuota(bucket, signedIn);
  const canSpend = await mindcaseSpendAllowed();
  if (!canSpend) {
    const note = mindcaseLive()
      ? "Pencarian baru sedang dijeda supaya kredit tidak habis. Vonis ini dari FAQ atau arsip."
      : "Mode contoh: kunci Mindcase belum terpasang, jadi cek memakai FAQ dan cuplikan sumber yang sudah disiapkan.";
    const fallback = {
      ...localCheck(clean, note),
      quotaRemaining: spent.remaining,
      quotaLimit: spent.limit,
    };
    await rememberAnswer("cek", clean, fallback);
    return fallback;
  }
  const live = await gatherLive(clean);
  if (!live.evidence.length) {
    return {
      ...localCheck(clean, "Pencarian langsung tidak membawa sumber baru. Ini vonis dari arsip."),
      quotaRemaining: spent.remaining,
      quotaLimit: spent.limit,
    };
  }

  const decided = decide(clean, live.evidence);
  let summary = summarize(decided.verdict, clean, live.evidence);
  const llm = await completeAnswer(
    "Kamu asisten cek info CPNS. Jawab bahasa Indonesia santai. Jangan mengarang. Pakai hanya bukti yang diberikan. Jangan bilang situs ini resmi BKN.",
    `Klaim:\n${clean}\n\nVonis awal: ${decided.verdict}\n\nBukti:\n${live.evidence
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
  };
  await rememberAnswer("cek", clean, result);
  return result;
}
