export const OFFICIAL_DOMAINS = [
  "bkn.go.id",
  "sscasn.bkn.go.id",
  "menpan.go.id",
  "jdih.menpan.go.id",
  "setneg.go.id",
  "indonesia.go.id",
];

export const CREDIBLE_NEWS = [
  "kompas.com",
  "detik.com",
  "cnnindonesia.com",
  "cnbcindonesia.com",
  "tempo.co",
  "antaranews.com",
  "suara.com",
  "liputan6.com",
  "republika.co.id",
  "mediaindonesia.com",
  "kumparan.com",
];

export function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

export function sourceKind(url: string): "resmi" | "berita" | "lain" {
  const host = hostnameOf(url);
  if (!host) return "lain";
  if (OFFICIAL_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`))) return "resmi";
  if (CREDIBLE_NEWS.some((d) => host === d || host.endsWith(`.${d}`))) return "berita";
  if (host.endsWith(".go.id")) return "resmi";
  return "lain";
}

export function isSafeHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    if (host === "localhost" || host.endsWith(".local")) return false;
    if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(host)) return false;
    if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) return false;
    return true;
  } catch {
    return false;
  }
}

export function extractUrls(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s)]+/gi) ?? [];
  return [...new Set(matches.map((u) => u.replace(/[.,;]+$/, "")).filter(isSafeHttpUrl))].slice(0, 3);
}

/** Cuplikan sumber datang sebagai markdown mentah. Rapikan sebelum ditampilkan. */
export function plainExcerpt(text: string, max = 260): string {
  const plain = text
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s*(?:[#>*|+-]+|\d+\.)\s*/gm, "")
    .replace(/[*_`#|]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length > max ? `${plain.slice(0, max).replace(/\s+\S*$/, "")}…` : plain;
}
