import { sql } from "./db";
import { mindcaseKey, mindcaseLive } from "./mindcase-env";

export const ANON_DAILY = 3;
export const USER_DAILY = 12;
export const DEFAULT_DAILY_BUDGET = 0.6;
export const DEFAULT_CREDIT_BUDGET = 20;

export type CreditSettings = {
  killSwitch: boolean;
  dailyBudgetUsd: number;
  creditBudgetUsd: number;
};

export type SpendSnapshot = {
  spentTodayUsd: number;
  spentTotalUsd: number;
  remainingTodayUsd: number;
  remainingCreditUsd: number;
  liveBalanceUsd: number | null;
  settings: CreditSettings;
  mindcaseLive: boolean;
  blockedReason: "kill" | "daily" | "total" | null;
};

function wibDay(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function wibDayStartIso(now = new Date()): string {
  const day = wibDay(now);
  return new Date(`${day}T00:00:00+07:00`).toISOString();
}

export async function getCreditSettings(): Promise<CreditSettings> {
  const rows = await sql<{
    kill_switch: boolean;
    daily_budget_usd: string | number;
    credit_budget_usd: string | number;
  }>("select kill_switch, daily_budget_usd, credit_budget_usd from credit_settings where id = $1", ["default"]);
  const row = rows[0];
  return {
    killSwitch: Boolean(row?.kill_switch),
    dailyBudgetUsd: Number(row?.daily_budget_usd ?? DEFAULT_DAILY_BUDGET),
    creditBudgetUsd: Number(row?.credit_budget_usd ?? DEFAULT_CREDIT_BUDGET),
  };
}

export async function updateCreditSettings(patch: {
  killSwitch?: boolean;
  dailyBudgetUsd?: number;
}): Promise<CreditSettings> {
  const current = await getCreditSettings();
  const next = {
    killSwitch: patch.killSwitch ?? current.killSwitch,
    dailyBudgetUsd: patch.dailyBudgetUsd ?? current.dailyBudgetUsd,
  };
  await sql(
    `insert into credit_settings (id, kill_switch, daily_budget_usd, credit_budget_usd, updated_at)
     values ('default', $1, $2, $3, now())
     on conflict (id) do update set
       kill_switch = excluded.kill_switch,
       daily_budget_usd = excluded.daily_budget_usd,
       updated_at = now()`,
    [next.killSwitch, next.dailyBudgetUsd, current.creditBudgetUsd],
  );
  return getCreditSettings();
}

async function sumSpend(sinceIso?: string): Promise<number> {
  if (sinceIso) {
    const [row] = await sql<{ usd: string }>(
      "select coalesce(sum(usd), 0)::text as usd from spend_log where cached = false and created_at >= $1",
      [sinceIso],
    );
    return Number(row?.usd ?? 0);
  }
  const [row] = await sql<{ usd: string }>(
    "select coalesce(sum(usd), 0)::text as usd from spend_log where cached = false",
  );
  return Number(row?.usd ?? 0);
}

export async function fetchLiveBalance(): Promise<number | null> {
  if (!mindcaseLive()) return null;
  try {
    const res = await fetch("https://api.mindcase.co/v1/balance", {
      headers: { Authorization: `Bearer ${mindcaseKey()}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { usd_remaining?: number };
    const value = body.usd_remaining;
    return typeof value === "number" ? value : null;
  } catch {
    return null;
  }
}

export async function spendSnapshot(includeLiveBalance = false): Promise<SpendSnapshot> {
  const settings = await getCreditSettings();
  const spentTodayUsd = await sumSpend(wibDayStartIso());
  const spentTotalUsd = await sumSpend();
  const remainingTodayUsd = Math.max(0, settings.dailyBudgetUsd - spentTodayUsd);
  const remainingCreditUsd = Math.max(0, settings.creditBudgetUsd - spentTotalUsd);
  let blockedReason: SpendSnapshot["blockedReason"] = null;
  if (settings.killSwitch) blockedReason = "kill";
  else if (spentTodayUsd >= settings.dailyBudgetUsd) blockedReason = "daily";
  else if (spentTotalUsd >= settings.creditBudgetUsd) blockedReason = "total";
  return {
    spentTodayUsd,
    spentTotalUsd,
    remainingTodayUsd,
    remainingCreditUsd,
    liveBalanceUsd: includeLiveBalance ? await fetchLiveBalance() : null,
    settings,
    mindcaseLive: mindcaseLive(),
    blockedReason,
  };
}

export async function mindcaseSpendAllowed(): Promise<boolean> {
  if (!mindcaseLive()) return false;
  const snap = await spendSnapshot(false);
  return snap.blockedReason === null;
}

export function quotaLimit(signedIn: boolean): number {
  return signedIn ? USER_DAILY : ANON_DAILY;
}

export type Quota = { used: number; limit: number; remaining: number; bonus: number };

export async function readQuota(bucket: string, userId: string | null): Promise<Quota> {
  const day = wibDay();
  const limit = quotaLimit(Boolean(userId));
  const [rows, users] = await Promise.all([
    sql<{ day: string; used: number }>("select day, used from daily_quotas where bucket_key = $1", [bucket]),
    userId ? sql<{ bonus_credits: number }>("select bonus_credits from users where id = $1", [userId]) : [],
  ]);
  const used = rows[0]?.day === day ? Number(rows[0].used) : 0;
  return { used, limit, remaining: Math.max(0, limit - used), bonus: Number(users[0]?.bonus_credits ?? 0) };
}

/** Kuota harian dipakai dulu, baru kredit bonus dari ajak teman. */
export async function consumeQuota(bucket: string, userId: string | null): Promise<Quota> {
  const day = wibDay();
  const current = await readQuota(bucket, userId);
  if (current.remaining > 0) {
    await sql(
      `insert into daily_quotas (bucket_key, day, used)
       values ($1, $2, 1)
       on conflict (bucket_key) do update set
         day = excluded.day,
         used = case when daily_quotas.day = excluded.day then daily_quotas.used + 1 else 1 end`,
      [bucket, day],
    );
  } else if (userId) {
    await sql("update users set bonus_credits = bonus_credits - 1 where id = $1 and bonus_credits > 0", [userId]);
  }
  return readQuota(bucket, userId);
}

export function quotaMessage(feature: "cek" | "tanya", signedIn: boolean): string {
  const limit = quotaLimit(signedIn);
  const label = feature === "cek" ? "cek hoaks" : "tanya";
  if (signedIn) {
    return `Kuota ${label} hari ini sudah habis (${limit} kali). Besok bisa lagi, atau ajak teman dari halaman akunmu untuk dapat kredit bonus.`;
  }
  return `Kuota ${label} hari ini sudah habis (${limit} kali untuk pengunjung tanpa akun). Besok bisa lagi. Kalau daftar akun gratis, kuotanya lebih longgar. Latihan SKD tetap bisa dipakai.`;
}

export function quotaBucket(feature: "cek" | "tanya", userId: string | null, visitorId: string | null, ip: string): string {
  if (userId) return `${feature}:user:${userId}`;
  if (visitorId) return `${feature}:visitor:${visitorId}`;
  return `${feature}:ip:${ip}`;
}
