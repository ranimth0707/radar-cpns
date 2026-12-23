import { askCpns } from "@/lib/ask";
import { currentUser, readVisitorId } from "@/lib/auth";
import { trackEvent, touchVisitor } from "@/lib/metrics";
import { clientIp, hitRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const ip = clientIp(request);
  const limited = await hitRateLimit(`tanya:${ip}`, 10, 60 * 60);
  if (!limited.ok) {
    return Response.json({ error: "Kuota tanya sejam ini sudah habis. Coba lagi nanti." }, { status: 429 });
  }
  const body = (await request.json().catch(() => null)) as { question?: string } | null;
  const question = body?.question?.trim() ?? "";
  if (question.length > 1000) {
    return Response.json({ error: "Pertanyaannya kepanjangan." }, { status: 400 });
  }
  const user = await currentUser();
  const visitor = await readVisitorId();
  if (visitor) await touchVisitor(visitor, user?.id ?? null);
  await trackEvent("tanya", visitor, user?.id ?? null, "/tanya");
  try {
    const result = await askCpns(question);
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal mencari jawaban";
    return Response.json({ error: message }, { status: 502 });
  }
}
