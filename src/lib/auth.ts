import { cookies } from "next/headers";
import { sql } from "./db";
import { hashPassword, newId, sha256, verifyPassword } from "./crypto";

const SESSION_COOKIE = "rc_session";
const VISITOR_COOKIE = "rc_vid";
const ADMIN_COOKIE = "rc_admin";

export type SessionUser = { id: string; email: string; name: string };

export async function readVisitorId(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(VISITOR_COOKIE)?.value ?? null;
}

export async function currentUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const rows = await sql<SessionUser & { expires_at: string | Date }>(
    `select u.id, u.email, u.name, s.expires_at
     from sessions s join users u on u.id = s.user_id
     where s.token_hash = $1`,
    [sha256(token)],
  );
  const row = rows[0];
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) return null;
  return { id: row.id, email: row.email, name: row.name };
}

export async function registerUser(email: string, name: string, password: string): Promise<SessionUser> {
  const id = newId();
  const passwordHash = await hashPassword(password);
  await sql("insert into users (id, email, name, password_hash) values ($1, $2, $3, $4)", [
    id,
    email,
    name,
    passwordHash,
  ]);
  return { id, email, name };
}

export async function loginUser(email: string, password: string): Promise<SessionUser | null> {
  const rows = await sql<{ id: string; email: string; name: string; password_hash: string }>(
    "select id, email, name, password_hash from users where email = $1",
    [email],
  );
  const row = rows[0];
  if (!row) return null;
  const ok = await verifyPassword(password, row.password_hash);
  if (!ok) return null;
  await sql("update users set last_seen_at = now() where id = $1", [row.id]);
  return { id: row.id, email: row.email, name: row.name };
}

export async function createSession(userId: string): Promise<string> {
  const token = newId() + newId();
  const expires = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString();
  await sql("insert into sessions (token_hash, user_id, expires_at) values ($1, $2, $3)", [
    sha256(token),
    userId,
    expires,
  ]);
  return token;
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await sql("delete from sessions where token_hash = $1", [sha256(token)]);
}

export function sessionCookie(token: string) {
  return {
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  };
}

export function clearSessionCookie() {
  return { ...sessionCookie(""), maxAge: 0 };
}

export function adminCookie(value: string) {
  return {
    name: ADMIN_COOKIE,
    value,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  };
}

export async function adminOk(): Promise<boolean> {
  const expected = process.env.ADMIN_STATS_PASSWORD?.trim() ?? "";
  if (!expected) return false;
  const jar = await cookies();
  const got = jar.get(ADMIN_COOKIE)?.value ?? "";
  return got !== "" && got === sha256(expected);
}

export { ADMIN_COOKIE, SESSION_COOKIE, VISITOR_COOKIE };
