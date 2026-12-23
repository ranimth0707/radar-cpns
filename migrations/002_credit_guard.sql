create table if not exists credit_settings (
  id text primary key,
  kill_switch boolean not null default false,
  daily_budget_usd numeric not null default 0.60,
  credit_budget_usd numeric not null default 20,
  updated_at timestamptz not null default now()
);

insert into credit_settings (id, kill_switch, daily_budget_usd, credit_budget_usd)
values ('default', false, 0.60, 20)
on conflict (id) do nothing;

create table if not exists daily_quotas (
  bucket_key text primary key,
  day text not null,
  used integer not null default 0
);

create table if not exists answer_cache (
  id text primary key,
  kind text not null,
  normalized text not null,
  tokens text not null,
  payload text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index if not exists answer_cache_kind_idx on answer_cache (kind, expires_at);
