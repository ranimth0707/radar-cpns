import { randomBytes } from "node:crypto";
import { sql } from "./db";

export const REFERRAL_BONUS = 5;
export const REFERRAL_MAX = 20;

export async function referralSummary(userId: string) {
  // Kode dibuat saat pertama kali dibuka; coalesce menjaga kode lama kalau ada dua permintaan bersamaan.
  const [user] = await sql<{ referral_code: string; bonus_credits: number }>(
    "update users set referral_code = coalesce(referral_code, $2) where id = $1 returning referral_code, bonus_credits",
    [userId, randomBytes(5).toString("hex")],
  );
  const [count] = await sql<{ joined: string; rewarded: string }>(
    "select count(*)::text as joined, count(rewarded_at)::text as rewarded from referrals where referrer_id = $1",
    [userId],
  );
  return {
    code: user.referral_code,
    credits: Number(user.bonus_credits),
    joined: Number(count.joined),
    rewarded: Number(count.rewarded),
    bonus: REFERRAL_BONUS,
    max: REFERRAL_MAX,
  };
}

/** Catat pengajak. Browser yang sudah pernah dipakai akun lain tidak dihitung, supaya tidak gampang mengajak diri sendiri. */
export async function recordReferral(code: string, referredId: string, visitorId: string | null): Promise<void> {
  if (!/^[a-f0-9]{10}$/.test(code)) return;
  await sql(
    `insert into referrals (referred_id, referrer_id)
     select $2, u.id from users u
     where u.referral_code = $1 and u.id <> $2
       and not exists (select 1 from visitors v where v.id = $3 and v.user_id is not null and v.user_id <> $2)
     on conflict (referred_id) do nothing`,
    [code, referredId, visitorId],
  );
}

/** Bonus keluar sekali, setelah teman menyelesaikan latihan pertamanya. */
export async function rewardReferral(referredId: string): Promise<boolean> {
  const rows = await sql(
    `with done as (
       update referrals r set rewarded_at = now()
       where r.referred_id = $1 and r.rewarded_at is null
         and (select count(*) from referrals x where x.referrer_id = r.referrer_id and x.rewarded_at is not null) < $3
       returning r.referrer_id, r.referred_id
     )
     update users set bonus_credits = bonus_credits + $2
     where id in (select referrer_id from done union select referred_id from done)
     returning id`,
    [referredId, REFERRAL_BONUS, REFERRAL_MAX],
  );
  return rows.length > 0;
}
