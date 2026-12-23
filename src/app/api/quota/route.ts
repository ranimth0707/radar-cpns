import { currentUser, readVisitorId } from "@/lib/auth";
import { quotaBucket, readQuota } from "@/lib/credits";
import { clientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const user = await currentUser();
  const visitor = await readVisitorId();
  const ip = clientIp(request);
  const signedIn = Boolean(user);
  const cek = await readQuota(quotaBucket("cek", user?.id ?? null, visitor, ip), signedIn);
  const tanya = await readQuota(quotaBucket("tanya", user?.id ?? null, visitor, ip), signedIn);
  return Response.json({ signedIn, cek, tanya });
}
