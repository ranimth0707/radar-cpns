import { clearSessionCookie, destroySession } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST() {
  await destroySession();
  const cookie = clearSessionCookie();
  const response = Response.json({ ok: true });
  response.headers.append("set-cookie", `${cookie.name}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`);
  return response;
}
