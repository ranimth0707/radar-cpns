import { checkClaim } from "@/lib/check";
import { currentUser, readVisitorId } from "@/lib/auth";
import { trackEvent, touchVisitor } from "@/lib/metrics";
import { clientIp, hitRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const ip = clientIp(request);
  const limited = await hitRateLimit(`cek:${ip}`, 20, 60 * 60);
  if (!limited.ok) {
    return Response.json({ error: "Terlalu sering dari jaringan ini. Coba lagi sejam lagi." }, { status: 429 });
  }
  const body = (await request.json().catch(() => null)) as { claim?: string } | null;
  const claim = body?.claim?.trim() ?? "";
  if (claim.length > 4000) {
    return Response.json({ error: "Teksnya kepanjangan. Potong sampai sekitar satu pesan chat." }, { status: 400 });
  }
  const user = await currentUser();
  const visitor = await readVisitorId();
  if (visitor) await touchVisitor(visitor, user?.id ?? null);
  await trackEvent("cek", visitor, user?.id ?? null, "/cek");
  try {
    const result = await checkClaim(claim, { userId: user?.id ?? null, visitorId: visitor, ip });
    if ("error" in result) {
      return Response.json(result, { status: result.status });
    }
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gagal mengecek";
    return Response.json({ error: message }, { status: 502 });
  }
}
