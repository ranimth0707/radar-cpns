import { adminCookie } from "@/lib/auth";
import { clientIp, hitRateLimit } from "@/lib/rate-limit";
import { sha256 } from "@/lib/crypto";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const limited = await hitRateLimit(`admin:${clientIp(request)}`, 8, 60 * 15);
  if (!limited.ok) return Response.json({ error: "Terlalu banyak percobaan." }, { status: 429 });
  const expected = process.env.ADMIN_STATS_PASSWORD?.trim() ?? "";
  if (!expected) {
    return Response.json({ error: "Halaman statistik belum dikunci. Password admin belum dipasang." }, { status: 503 });
  }
  const body = (await request.json().catch(() => null)) as { password?: string } | null;
  const password = body?.password ?? "";
  if (sha256(password) !== sha256(expected)) {
    return Response.json({ error: "Password salah." }, { status: 401 });
  }
  const cookie = adminCookie(sha256(password));
  const response = Response.json({ ok: true });
  response.headers.append(
    "set-cookie",
    `${cookie.name}=${encodeURIComponent(cookie.value)}; Path=/; Max-Age=${cookie.maxAge}; HttpOnly; SameSite=Lax${cookie.secure ? "; Secure" : ""}`,
  );
  return response;
}
