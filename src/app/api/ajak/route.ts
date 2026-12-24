import { currentUser } from "@/lib/auth";
import { referralSummary } from "@/lib/referral";

export const runtime = "nodejs";

export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Masuk dulu untuk melihat tautan ajakan." }, { status: 401 });
  return Response.json(await referralSummary(user.id));
}
