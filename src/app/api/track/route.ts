import { currentUser, readVisitorId } from "@/lib/auth";
import { touchVisitor, trackEvent } from "@/lib/metrics";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { path?: string } | null;
  const pathName = (body?.path ?? "/").slice(0, 80);
  const visitor = await readVisitorId();
  const user = await currentUser();
  if (visitor) await touchVisitor(visitor, user?.id ?? null);
  await trackEvent("page_view", visitor, user?.id ?? null, pathName);
  return Response.json({ ok: true });
}
