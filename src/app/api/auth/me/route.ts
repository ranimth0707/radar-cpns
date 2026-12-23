import { currentUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET() {
  const user = await currentUser();
  return Response.json({ user: user ? { name: user.name, email: user.email } : null });
}
