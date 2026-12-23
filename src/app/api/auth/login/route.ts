import { createSession, loginUser, readVisitorId, sessionCookie } from "@/lib/auth";
import { trackEvent, touchVisitor } from "@/lib/metrics";
import { clientIp, hitRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const limited = await hitRateLimit(`login:${clientIp(request)}`, 10, 60 * 15);
  if (!limited.ok) {
    return Response.json({ error: "Terlalu banyak percobaan masuk. Tunggu sebentar." }, { status: 429 });
  }
  const body = (await request.json().catch(() => null)) as { email?: string; password?: string } | null;
  const email = body?.email?.trim().toLowerCase() ?? "";
  const password = body?.password ?? "";
  const user = await loginUser(email, password);
  if (!user) return Response.json({ error: "Email atau kata sandi belum cocok." }, { status: 401 });
  const token = await createSession(user.id);
  const visitor = await readVisitorId();
  if (visitor) await touchVisitor(visitor, user.id);
  await trackEvent("login", visitor, user.id, "/masuk");
  const cookie = sessionCookie(token);
  const response = Response.json({ user: { name: user.name, email: user.email } });
  response.headers.append(
    "set-cookie",
    `${cookie.name}=${cookie.value}; Path=/; Max-Age=${cookie.maxAge}; HttpOnly; SameSite=Lax${cookie.secure ? "; Secure" : ""}`,
  );
  return response;
}
