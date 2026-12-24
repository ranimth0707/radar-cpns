export type SourceKind = "resmi" | "berita" | "lain";

export type Evidence = {
  title: string;
  url: string;
  source: string;
  excerpt: string;
  kind: SourceKind;
};

export type FeedItem = {
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  kind: SourceKind;
};

export type Verdict = "Terverifikasi resmi" | "Belum terverifikasi" | "Kemungkinan hoaks/penipuan";

export type CheckResult = {
  verdict: Verdict;
  summary: string;
  reasons: string[];
  evidence: Evidence[];
  mode: "live" | "contoh";
  cached: boolean;
  estimatedUsd: number;
  reused?: "faq" | "mirip" | "arsip";
  quotaRemaining?: number;
  quotaLimit?: number;
  quotaBonus?: number;
};

export type AskResult = {
  answer: string;
  evidence: Evidence[];
  mode: "live" | "contoh";
  cached: boolean;
  estimatedUsd: number;
  usedLlm: boolean;
  reused?: "faq" | "mirip" | "arsip";
  quotaRemaining?: number;
  quotaLimit?: number;
  quotaBonus?: number;
};
