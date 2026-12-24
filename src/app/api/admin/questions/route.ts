import { adminOk } from "@/lib/auth";
import { fullPackage, listDrafts, reviewDraft, runQuestionAgent } from "@/lib/question-agent";
import { hitRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 300;

const DENIED = { error: "Khusus pengelola." };

async function snapshot() {
  const [drafts, live] = await Promise.all([listDrafts(), fullPackage()]);
  const count = (section: string) => live.filter((q) => q.section === section).length;
  return { drafts, live: { TWK: count("TWK"), TIU: count("TIU"), TKP: count("TKP") } };
}

export async function GET() {
  if (!(await adminOk())) return Response.json(DENIED, { status: 401 });
  return Response.json(await snapshot());
}

export async function POST(request: Request) {
  if (!(await adminOk())) return Response.json(DENIED, { status: 401 });
  const body = (await request.json().catch(() => null)) as { section?: string; id?: string; status?: string } | null;

  if (body?.id && (body.status === "approved" || body.status === "rejected")) {
    if (!(await reviewDraft(body.id, body.status))) return Response.json({ error: "Soal ini sudah ditinjau." }, { status: 409 });
    return Response.json(await snapshot());
  }
  if (body?.section === "TWK" || body?.section === "TIU" || body?.section === "TKP") {
    const limited = await hitRateLimit("agen-soal", 12, 60 * 60 * 24);
    if (!limited.ok) return Response.json({ error: "Batas 12 kali per hari sudah habis." }, { status: 429 });
    const run = await runQuestionAgent(body.section);
    if (run.error) return Response.json({ error: run.error }, { status: 502 });
    return Response.json({ ...(await snapshot()), saved: run.saved });
  }
  return Response.json({ error: "Permintaan tidak dikenal." }, { status: 400 });
}
