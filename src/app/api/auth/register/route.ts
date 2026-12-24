import { createSession, readVisitorId, registerUser, sessionCookie } from "@/lib/auth";
import { sql } from "@/lib/db";
import { trackEvent, touchVisitor } from "@/lib/metrics";
import { recordReferral } from "@/lib/referral";
import { clientIp, hitRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const ip = clientIp(request);
  const limited = await hitRateLimit(`reg:${ip}`, 5, 60 * 60);
  if (!limited.ok) {
    return Response.json({ error: "Terlalu banyak percobaan daftar dari jaringan ini." }, { status: 429 });
  }
  const body = (await request.json().catch(() => null)) as {
    email?: string;
    name?: string;
    password?: string;
    website?: string;
    ref?: string;
  } | null;
  if (body?.website) {
    return Response.json({ error: "Pendaftaran ditolak." }, { status: 400 });
  }
  const email = body?.email?.trim().toLowerCase() ?? "";
  const name = body?.name?.trim().slice(0, 60) ?? "";
  const password = body?.password ?? "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || name.length < 2 || password.length < 8) {
    return Response.json({ error: "Isi nama, email yang valid, dan kata sandi minimal 8 karakter." }, { status: 400 });
  }
  const existing = await sql("select id from users where email = $1", [email]);
  if (existing.length) {
    return Response.json({ error: "Email ini sudah terdaftar. Masuk saja." }, { status: 409 });
  }
  const user = await registerUser(email, name, password);
  const token = await createSession(user.id);
  const visitor = await readVisitorId();
  // Dicatat sebelum touchVisitor, karena itu mengganti pemilik browser ini.
  if (typeof body?.ref === "string") await recordReferral(body.ref, user.id, visitor);
  if (visitor) await touchVisitor(visitor, user.id);
  await trackEvent("signup", visitor, user.id, "/daftar");
  const response = Response.json({ user: { name: user.name, email: user.email } });
  response.headers.append("set-cookie", serialize(sessionCookie(token)));
  return response;
}

function serialize(cookie: ReturnType<typeof sessionCookie>) {
  return `${cookie.name}=${cookie.value}; Path=${cookie.path}; Max-Age=${cookie.maxAge}; HttpOnly; SameSite=Lax${cookie.secure ? "; Secure" : ""}`;
}
