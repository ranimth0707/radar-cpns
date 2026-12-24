create table if not exists generated_questions (
  id text primary key,
  section text not null,
  topic text not null,
  prompt text not null,
  choices text not null,
  explain text not null,
  sources text not null,
  check_ok boolean not null default false,
  check_note text not null default '',
  status text not null default 'draft',
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index if not exists generated_questions_status_idx on generated_questions (status, created_at);

alter table users add column if not exists referral_code text unique;
alter table users add column if not exists bonus_credits integer not null default 0;

create table if not exists referrals (
  referred_id text primary key references users(id),
  referrer_id text not null references users(id),
  created_at timestamptz not null default now(),
  rewarded_at timestamptz
);

create index if not exists referrals_referrer_idx on referrals (referrer_id);
