import { sha256 } from "./crypto";
import { completeAnswer } from "./llm";
import { mindcaseLive, rowsToEvidence, runMindcase } from "./mindcase";
import { mockSearch } from "./mock";
import { extractUrls, OFFICIAL_DOMAINS } from "./sources";
import type { CheckResult, Evidence, Verdict } from "./types";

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
  /slot terbatas.*bayar/i,
];

function scamHits(text: string): string[] {
  return SCAM_PATTERNS.filter((re) => re.test(text)).map((re) => re.source.replace(/\\/g, ""));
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
  const scams = scamHits(claim);
  const official = evidence.filter((e) => e.kind === "resmi");
  const news = evidence.filter((e) => e.kind === "berita");
  const score = overlapScore(claim, evidence.filter((e) => e.kind !== "lain"));

  if (scams.length) {
    reasons.push("Ada kata yang sering muncul di modus penipuan CPNS, misalnya janji lolos atau minta bayar.");
  }
  if (official.length) reasons.push(`Ketemu ${official.length} sumber resmi (.go.id atau portal BKN).`);
  if (news.length) reasons.push(`Ketemu ${news.length} liputan media yang bisa dicek.`);
  if (!evidence.length) reasons.push("Belum ketemu sumber yang bisa dibuka ulang.");

  if (scams.length && official.length === 0) {
    return { verdict: "Kemungkinan hoaks/penipuan", reasons };
  }
  if (scams.length && /bayar|transfer|rekening|jaminan lolos|orang dalam/i.test(claim)) {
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

async function gatherLive(claim: string): Promise<{ evidence: Evidence[]; usd: number; cached: boolean }> {
  const urls = extractUrls(claim);
  const query = claim.replace(/https?:\/\/\S+/g, " ").replace(/\s+/g, " ").trim().slice(0, 180) || "CPNS 2026";
  let usd = 0;
  let cached = true;
  const evidence: Evidence[] = [];

  const search = await runMindcase(
    "web/search",
    {
      query: [`${query} CPNS`, `${query} site:bkn.go.id OR site:sscasn.bkn.go.id`],
      maxResults: 5,
      country: "id",
    },
    `search:${sha256(query)}`,
    60 * 60 * 12,
    0.01,
  );
  usd += search.usd;
  cached = cached && search.cached;
  evidence.push(...rowsToEvidence(search.rows, "web"));

  const news = await runMindcase(
    "google/news",
    { query: `${query} CPNS`, maxResults: 4, timeframe: "1y", region_language: "ID:id" },
    `news:${sha256(query)}`,
    60 * 60 * 6,
    0.008,
  );
  usd += news.usd;
  cached = cached && news.cached;
  evidence.push(...rowsToEvidence(news.rows, "berita"));

  const scrapeUrls = [
    ...urls,
    ...evidence.filter((e) => e.kind === "resmi").map((e) => e.url),
  ].slice(0, 2);
  if (scrapeUrls.length) {
    const scraped = await runMindcase(
      "web/scrape",
      { urls: scrapeUrls },
      `scrape:${sha256(scrapeUrls.join("|"))}`,
      60 * 60 * 24,
      0.0025 * scrapeUrls.length,
    );
    usd += scraped.usd;
    cached = cached && scraped.cached;
    evidence.push(...rowsToEvidence(scraped.rows, "halaman"));
  }

  if (/telegram|whatsapp| diteruskan|viral|hoaks/i.test(claim)) {
    const tg = await runMindcase(
      "telegram/search",
      { queries: [query.slice(0, 80)], maxResults: 3 },
      `tg:${sha256(query)}`,
      60 * 60 * 12,
      0.0195,
    );
    usd += tg.usd;
    cached = cached && tg.cached;
    evidence.push(...rowsToEvidence(tg.rows, "Telegram"));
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

export async function checkClaim(claim: string): Promise<CheckResult> {
  const clean = claim.trim().slice(0, 4000);
  if (clean.length < 8) {
    return {
      verdict: "Belum terverifikasi",
      summary: "Tempel dulu pesan atau tautannya. Minimal beberapa kata biar bisa dicari.",
      reasons: ["Teks terlalu pendek."],
      evidence: [],
      mode: mindcaseLive() ? "live" : "contoh",
      cached: false,
      estimatedUsd: 0,
    };
  }

  if (!mindcaseLive()) {
    const evidence = mockSearch(clean);
    const decided = decide(clean, evidence);
    return {
      verdict: decided.verdict,
      summary: summarize(decided.verdict, clean, evidence),
      reasons: [
        "Mode contoh: kunci Mindcase belum terpasang, jadi pencarian memakai cuplikan sumber yang sudah disiapkan.",
        ...decided.reasons,
      ],
      evidence,
      mode: "contoh",
      cached: false,
      estimatedUsd: 0,
    };
  }

  const live = await gatherLive(clean);
  const decided = decide(clean, live.evidence);
  let summary = summarize(decided.verdict, clean, live.evidence);
  const llm = await completeAnswer(
    "Kamu asisten cek info CPNS. Jawab bahasa Indonesia santai. Jangan mengarang. Pakai hanya bukti yang diberikan. Jangan bilang situs ini resmi BKN.",
    `Klaim:\n${clean}\n\nVonis awal: ${decided.verdict}\n\nBukti:\n${live.evidence
      .map((e) => `- ${e.title} (${e.url}): ${e.excerpt}`)
      .join("\n")}\n\nTulis 2-3 kalimat ringkas. Sebut kalau bukti kurang.`,
  );
  if (llm) summary = llm;
  return {
    verdict: decided.verdict,
    summary,
    reasons: decided.reasons,
    evidence: live.evidence,
    mode: "live",
    cached: live.cached,
    estimatedUsd: Number(live.usd.toFixed(4)),
  };
}

export { OFFICIAL_DOMAINS };
