import { sourceKind } from "./sources.ts";
import type { Evidence, Verdict } from "./types";

/**
 * Aturan vonis: "Terverifikasi resmi" hanya keluar kalau satu sumber yang sama memuat
 * seluruh isi klaim (kata kunci, tanggal, angka, dan arah kalimatnya). Kalau ragu,
 * hasilnya "Belum terverifikasi".
 */

const MONTHS = [
  "januari", "februari", "maret", "april", "mei", "juni",
  "juli", "agustus", "september", "oktober", "november", "desember",
];
const MONTH_ALIAS: Record<string, string> = {
  jan: "januari", feb: "februari", mar: "maret", apr: "april", jun: "juni", jul: "juli",
  agu: "agustus", agt: "agustus", sep: "september", sept: "september", okt: "oktober",
  nov: "november", nop: "november", des: "desember",
};
const MONTH = MONTHS.join("|");

const URL_RE = /https?:\/\/\S+|\b(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/\S*)?/gi;
const NEGATION = /\b(?:tidak|tak|bukan|belum|tanpa|jangan|gak|ga|nggak|enggak|ndak)\b/;

// Kata yang tidak mengubah isi klaim. Jangan masukkan kata yang membatasi makna
// (hanya, semua, otomatis, mulai, batal, dan sejenisnya).
const FILLER = new Set(
  [
    "yang", "dan", "atau", "untuk", "dari", "dengan", "pada", "ini", "itu", "ada", "adalah", "apa", "apakah",
    "saya", "aku", "kamu", "dong", "sih", "nih", "guys", "halo", "min", "admin", "benar", "bener", "betul",
    "katanya", "kabarnya", "kabar", "info", "informasi", "berita", "resmi", "pengumuman", "diumumkan", "jadwal",
    "dijadwalkan", "tetap", "masih", "akan", "sudah", "telah", "sampai", "hingga", "tanggal", "bulan", "tahun",
    "cpns", "casn", "bahwa", "yaitu", "oleh", "para",
    "tidak", "tak", "bukan", "belum", "tanpa", "jangan", "gak", "nggak", "enggak", "ndak",
  ].map(stem),
);

function stem(word: string): string {
  let out = word;
  for (const suffix of ["nya", "lah", "kan", "an"]) {
    if (out.endsWith(suffix) && out.length - suffix.length >= 4) {
      out = out.slice(0, -suffix.length);
      break;
    }
  }
  for (let i = 0; i < 2; i++) {
    const next = out.replace(/^(?:meng|mem|men|peng|pem|pen|per|ber|ter|di)(?=[a-z]{4})/, "");
    if (next === out) break;
    out = next;
  }
  return out;
}

function clean(text: string): string {
  return text
    .toLowerCase()
    .replace(URL_RE, " ")
    .replace(/\b(\d{1,2})[/-](\d{1,2})[/-](20\d\d)\b/g, (all, d, m, y) =>
      MONTHS[Number(m) - 1] ? `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}` : all,
    )
    .replace(/\b(jan|feb|mar|apr|jun|jul|agu|agt|sept?|okt|nov|nop|des)\b\.?/g, (_, m) => MONTH_ALIAS[m])
    .replace(/(\d)\s*(?:[-–—]|s\s*[./]\s*d\.?|sd|sampai|hingga)\s*(?=\d)/g, "$1-");
}

function isDateLine(line: string): boolean {
  const text = clean(line);
  return new RegExp(MONTH).test(text) && !/[a-z]/.test(text.replace(new RegExp(MONTH, "g"), ""));
}

/**
 * Halaman jadwal instansi menaruh nama tahap dan tanggalnya di baris terpisah. Gabungkan
 * hanya kalau susunannya jelas, supaya tanggal tidak menempel ke tahap sebelahnya:
 * "* 9 Januari - 11 Januari" lalu "Masa Sanggah", atau "### Masa Sanggah" lalu "9 - 11 Januari".
 */
function joinSchedule(text: string): string {
  const lines = text.split("\n").filter((line) => line.trim());
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const next = lines[i + 1];
    if (next && isDateLine(line) && /^\s*[*-]\s/.test(line) && !isDateLine(next)) {
      out.push(`${next} ${line}`);
      i++;
    } else if (next && /^\s*#/.test(line) && !isDateLine(line) && isDateLine(next) && !/^\s*(?:#|[*-]\s)/.test(next)) {
      out.push(`${line} ${next}`);
      i++;
    } else {
      out.push(line);
    }
  }
  return out.join("\n");
}

function clausesOf(text: string): string[] {
  return clean(joinSchedule(text))
    .split(/[.,;!?](?=\s|$)|\n|\b(?:tapi|tetapi|namun)\b/)
    .map((part) => part.trim())
    .filter(Boolean);
}

type Clause = {
  words: Set<string>;
  facts: Set<string>;
  years: Set<string>;
  seasons: Set<string>;
  negated: boolean;
};

function parse(clause: string): Clause {
  const facts = new Set<string>();
  const years = new Set<string>();
  const seasons = new Set<string>();
  const rest = clause
    // "CPNS 2026" adalah nama musim seleksi, bukan tahun kejadian.
    .replace(/\b(?:cpns|casn|skd|skb)\s+(20\d\d)\b/g, (all, y) => {
      seasons.add(y);
      return all.replace(y, " ");
    })
    .replace(new RegExp(`\\b(\\d{1,2})(?:-(\\d{1,2}))?\\s+(${MONTH})\\b`, "g"), (_, a, b, month) => {
      facts.add(`${Number(a)} ${month}`);
      if (b) facts.add(`${Number(b)} ${month}`);
      facts.add(month);
      return " ";
    })
    .replace(new RegExp(`\\b(${MONTH})\\b`, "g"), (_, month) => {
      facts.add(month);
      return " ";
    })
    .replace(/\b20\d\d\b/g, (y) => {
      years.add(y);
      return " ";
    })
    // Angka diikat ke bagian tesnya supaya "TWK 80, TIU 65" tidak dianggap sama dengan sebaliknya.
    .replace(
      /\b(twk|tiu|tkp)\b([^a-z0-9]*(?:(?:minimal|min|adalah|menjadi|jadi|sebesar)\b[^a-z0-9]*)?)(\d+)/g,
      (_, section, between, n) => {
        facts.add(`${section} ${n}`);
        return `${section}${between} `;
      },
    )
    .replace(/[a-z]*\d+(?:[.,]\d+)*[a-z]*/g, (n) => {
      facts.add(n);
      return " ";
    });
  const words = new Set(
    rest
      .split(/[^a-z]+/)
      .filter((w) => w.length > 2)
      .map(stem)
      .filter((w) => !FILLER.has(w)),
  );
  return { words, facts, years, seasons, negated: NEGATION.test(clause) };
}

function within(needed: Set<string>, ...pools: Set<string>[]): boolean {
  return [...needed].every((item) => pools.some((pool) => pool.has(item)));
}

const EMPTY: Clause = { words: new Set(), facts: new Set(), years: new Set(), seasons: new Set(), negated: false };

/** Apakah sumber ini, sendirian, memuat semua bagian klaim? */
export function supportsClaim(claim: string, source: Pick<Evidence, "title" | "excerpt">): boolean {
  const wanted = clausesOf(claim)
    .map(parse)
    .filter((c) => c.words.size || c.facts.size);
  if (!wanted.some((c) => c.words.size)) return false;

  // Judul tanpa tanggal atau angka boleh jadi konteks tiap kalimat. Judul yang memuat
  // tanggal diperlakukan sebagai kalimat sendiri supaya tanggalnya tidak tertukar topik.
  const title = parse(clean(source.title));
  const context = title.facts.size || title.negated ? EMPTY : title;
  const have = [...clausesOf(source.title), ...clausesOf(source.excerpt)].map(parse);
  const years = new Set([title, ...have].flatMap((c) => [...c.years, ...c.seasons]));

  return wanted.every(
    (want) =>
      within(want.seasons, years) &&
      have.some(
        (got) =>
          got.negated === want.negated &&
          within(want.facts, got.facts) &&
          within(want.years, got.years, context.years, context.seasons) &&
          within(want.words, got.words, context.words),
      ),
  );
}

const MONEY = /\b(?:(?:mem|di)?bayar(?:an|kan)?|pembayaran|(?:di)?transfer|rekening|biaya administrasi)\b/g;
const PROMISE = /\b(?:(?:jaminan|dijamin|garansi|pasti)\s+(?:lolos|lulus|kelulusan)|orang dalam)\b/g;
const SUSPICIOUS = /\b(?:jalur khusus|bocoran|titip absen|(?:wa|whatsapp) admin)\b/g;
// Penyangkalan harus langsung mengenai katanya: "tidak perlu bayar" aman,
// "tidak perlu ragu, transfer sekarang" tetap mencurigakan.
const DENIED =
  /\b(?:tidak|tak|bukan|tanpa|jangan|gak|ga|nggak|enggak)(?:\s+(?:perlu|usah|harus|ada|pernah|akan|boleh|mau|dipungut|meminta|minta|jalur|lewat|percaya))*\s+$/;
const SALARY = /\b(?:gaji|tunjangan|tukin)\b/;

function asserted(clause: string, pattern: RegExp): boolean {
  return [...clause.matchAll(pattern)].some((m) => !DENIED.test(clause.slice(0, m.index)));
}

export function isScam(text: string): boolean {
  return clausesOf(text).some(
    (clause) => asserted(clause, PROMISE) || (!SALARY.test(clause) && asserted(clause, MONEY)),
  );
}

function hasUntrustedLink(text: string): boolean {
  return (text.match(URL_RE) ?? []).some((raw) => {
    const url = /^https?:/i.test(raw) ? raw : `https://${raw}`;
    return sourceKind(url.replace(/[.,;)]+$/, "")) === "lain";
  });
}

/**
 * Pendaftaran semula ditutup 21 Desember, lalu diperpanjang ke 27 Desember 2026 (surat BKN
 * 9002/B-KS.04.01/SD/K/2026). Banyak situs instansi masih memuat tanggal lama.
 */
function usesOldDeadline(claim: string): boolean {
  const parts = clausesOf(claim).map(parse);
  const facts = new Set(parts.flatMap((c) => [...c.facts]));
  const words = new Set(parts.flatMap((c) => [...c.words]));
  return facts.has("21 desember") && !facts.has("27 desember") && (words.has(stem("pendaftaran")) || words.has(stem("ditutup")));
}

/** Klaim dengan tautan asing tidak boleh dicap resmi walau teksnya benar. */
export function canVerify(claim: string): boolean {
  return !isScam(claim) && !hasUntrustedLink(claim);
}

export function decide(claim: string, evidence: Evidence[]): { verdict: Verdict; reasons: string[] } {
  const reasons: string[] = [];
  if (isScam(claim)) {
    return {
      verdict: "Kemungkinan hoaks/penipuan",
      reasons: [
        "Ada pola yang sering muncul di modus penipuan CPNS: janji lolos, orang dalam, atau minta uang.",
        "Pendaftaran dan kelulusan CPNS tidak lewat transfer ke perorangan.",
      ],
    };
  }
  if (clausesOf(claim).some((clause) => asserted(clause, SUSPICIOUS))) {
    reasons.push("Ada kata yang sering dipakai di modus penipuan CPNS. Hati-hati.");
  }

  if (usesOldDeadline(claim)) {
    reasons.push("Tanggal 21 Desember adalah jadwal lama. BKN memperpanjang pendaftaran sampai 27 Desember 2026.");
    return { verdict: "Belum terverifikasi", reasons };
  }

  const supporting = evidence.filter((e) => e.kind !== "lain" && supportsClaim(claim, e));
  const official = supporting.filter((e) => e.kind === "resmi");
  const outlets = new Set(supporting.filter((e) => e.kind === "berita").map((e) => e.source.toLowerCase()));

  if (hasUntrustedLink(claim)) {
    reasons.push("Pesannya memuat tautan di luar situs resmi dan media yang kami kenal. Jangan isi data di sana.");
  } else if (official.length > 0 || outlets.size >= 2) {
    if (official.length) reasons.push(`Isi klaim cocok dengan ${official.length} sumber resmi.`);
    if (outlets.size) reasons.push(`Isi klaim cocok dengan liputan ${outlets.size} media.`);
    return { verdict: "Terverifikasi resmi", reasons };
  }

  if (!evidence.length) {
    reasons.push("Belum ketemu sumber yang bisa dibuka ulang.");
  } else if (outlets.size === 1) {
    reasons.push("Baru satu media yang memuat isi klaim ini. Belum ada sumber resmi atau media kedua.");
  } else if (!supporting.length) {
    reasons.push("Ada sumber dengan topik mirip, tetapi belum ada yang memuat isi, tanggal, dan angka klaim ini secara utuh.");
  }
  reasons.push("Sumbernya belum cukup untuk bilang ini pasti benar atau pasti hoaks.");
  return { verdict: "Belum terverifikasi", reasons };
}
