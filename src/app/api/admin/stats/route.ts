import { adminOk } from "@/lib/auth";
import { answerCacheCount } from "@/lib/answer-cache";
import { spendSnapshot } from "@/lib/credits";
import { llmConfig } from "@/lib/llm";
import { adminStats } from "@/lib/metrics";

export const runtime = "nodejs";

export async function GET() {
  if (!(await adminOk())) return Response.json({ error: "Khusus pengelola." }, { status: 401 });
  const stats = await adminStats();
  const credits = await spendSnapshot(true);
  return Response.json({
    ...stats,
    mindcaseLive: credits.mindcaseLive,
    llmReady: Boolean(llmConfig()),
    credits,
    answerCacheCount: await answerCacheCount(),
  });
}
