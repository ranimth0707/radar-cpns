import { currentUser, readVisitorId } from "@/lib/auth";
import { sql } from "@/lib/db";
import { trackEvent, touchVisitor } from "@/lib/metrics";
import { newId } from "@/lib/crypto";
import { publicQuestion, questionsFor } from "@/lib/questions";
import { fullPackage } from "@/lib/question-agent";
import { rewardReferral } from "@/lib/referral";
import { scoreAttempt, studyPlan } from "@/lib/score";
import { clientIp, hitRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (url.searchParams.get("mode") === "info") {
    return Response.json({ sample: questionsFor("sample").length, full: (await fullPackage()).length });
  }
  const mode = url.searchParams.get("mode") === "full" ? "full" : "sample";
  if (mode === "full") {
    const user = await currentUser();
    if (!user) return Response.json({ error: "Masuk dulu untuk membuka paket lengkap." }, { status: 401 });
  }
  return Response.json({
    mode,
    questions: (mode === "full" ? await fullPackage() : questionsFor("sample")).map(publicQuestion),
  });
}

export async function POST(request: Request) {
  const limited = await hitRateLimit(`quiz:${clientIp(request)}`, 20, 60 * 60);
  if (!limited.ok) return Response.json({ error: "Terlalu banyak percobaan latihan." }, { status: 429 });

  const body = (await request.json().catch(() => null)) as {
    mode?: string;
    answers?: Record<string, string>;
    ids?: string[];
  } | null;
  const mode = body?.mode === "full" ? "full" : "sample";
  const user = await currentUser();
  if (mode === "full" && !user) {
    return Response.json({ error: "Paket lengkap kebuka setelah daftar akun." }, { status: 401 });
  }
  const answers = body?.answers ?? {};
  // Soal baru bisa terbit saat orang sedang mengerjakan, jadi nilai hanya soal yang mereka terima.
  const ids = Array.isArray(body?.ids) ? new Set(body.ids) : null;
  const pool = mode === "full" ? await fullPackage() : questionsFor("sample");
  const set = ids ? pool.filter((q) => ids.has(q.id)) : pool;
  if (!set.length) return Response.json({ error: "Soalnya tidak dikenali. Muat ulang halaman." }, { status: 400 });
  const scored = scoreAttempt(set, answers);
  const visitor = await readVisitorId();
  if (visitor) await touchVisitor(visitor, user?.id ?? null);
  await trackEvent(mode === "full" ? "latihan_full" : "latihan_sample", visitor, user?.id ?? null, "/latihan");
  await sql(
    "insert into quiz_attempts (id, user_id, visitor_id, mode, twk, tiu, tkp) values ($1, $2, $3, $4, $5, $6, $7)",
    [newId(), user?.id ?? null, visitor, mode, scored.twk, scored.tiu, scored.tkp],
  );
  const finished = set.length >= 9 && set.every((q) => q.choices.some((c) => c.id === answers[q.id]));
  if (user && finished) await rewardReferral(user.id);
  const skdStart = new Date("2027-02-02T00:00:00+07:00").getTime();
  const daysLeft = Math.max(0, Math.ceil((skdStart - Date.now()) / 86_400_000));
  return Response.json({
    ...scored,
    plan: studyPlan(scored.weakest.section, daysLeft),
    mode,
  });
}
