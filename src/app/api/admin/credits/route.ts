import { adminOk } from "@/lib/auth";
import { spendSnapshot, updateCreditSettings } from "@/lib/credits";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!(await adminOk())) return Response.json({ error: "Khusus pengelola." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as {
    killSwitch?: boolean;
    dailyBudgetUsd?: number;
  } | null;
  const daily = body?.dailyBudgetUsd;
  if (daily !== undefined && (!Number.isFinite(daily) || daily < 0.05 || daily > 5)) {
    return Response.json({ error: "Batas harian harus antara 0.05 dan 5 dolar." }, { status: 400 });
  }
  await updateCreditSettings({
    killSwitch: body?.killSwitch,
    dailyBudgetUsd: daily,
  });
  return Response.json(await spendSnapshot(true));
}
