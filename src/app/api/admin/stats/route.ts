import { adminOk } from "@/lib/auth";
import { mindcaseLive } from "@/lib/mindcase";
import { adminStats } from "@/lib/metrics";
import { llmConfig } from "@/lib/llm";

export const runtime = "nodejs";

export async function GET() {
  if (!(await adminOk())) return Response.json({ error: "Khusus pengelola." }, { status: 401 });
  const stats = await adminStats();
  return Response.json({
    ...stats,
    mindcaseLive: mindcaseLive(),
    llmReady: Boolean(llmConfig()),
  });
}
