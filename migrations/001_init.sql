create table if not exists app_secrets (
  name text primary key,
  value text not null,
  created_at timestamptz not null default now()
);

create table if not exists users (
  id text primary key,
  email text not null unique,
  name text not null,
  password_hash text not null,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create table if not exists sessions (
  token_hash text primary key,
  user_id text not null references users(id),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists visitors (
  id text primary key,
  user_id text references users(id),
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  hit_count integer not null default 0
);

create table if not exists events (
  id text primary key,
  visitor_id text,
  user_id text,
  kind text not null,
  path text,
  created_at timestamptz not null default now()
);

create table if not exists api_cache (
  cache_key text primary key,
  payload text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists rate_limits (
  bucket_key text primary key,
  window_start timestamptz not null,
  hit_count integer not null default 0
);

create table if not exists spend_log (
  id text primary key,
  api_id text not null,
  usd numeric not null default 0,
  cached boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists quiz_attempts (
  id text primary key,
  user_id text,
  visitor_id text,
  mode text not null,
  twk integer not null,
  tiu integer not null,
  tkp integer not null,
  created_at timestamptz not null default now()
);

create index if not exists events_created_idx on events (created_at);
create index if not exists events_kind_idx on events (kind);
create index if not exists visitors_last_seen_idx on visitors (last_seen_at);
create index if not exists sessions_user_idx on sessions (user_id);
