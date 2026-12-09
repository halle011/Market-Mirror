-- Market Mirror: initial schema
-- All tables have RLS enabled with NO policies: only server code using the
-- service-role key (which bypasses RLS) can read or write. The browser never talks to Supabase.

create extension if not exists pgcrypto;

-- ── Profiles ─────────────────────────────────────────────────────────────
create table profiles (
  id          uuid primary key default gen_random_uuid(),
  wallet      text unique,                       -- null for guests
  created_at  timestamptz not null default now()
);

create table profile_types (
  profile_id  uuid not null references profiles(id) on delete cascade,
  type        text not null check (type in (
                'trader','long_term_holder','defi_explorer','nft_collector',
                'builder','researcher','beginner','just_curious')),
  primary key (profile_id, type)
);

create table interests (
  profile_id   uuid not null references profiles(id) on delete cascade,
  category_id  text not null,                    -- CoinGecko category id
  weight       numeric not null default 1 check (weight >= 0 and weight <= 1),
  primary key (profile_id, category_id)
);

create table watchlist (
  profile_id  uuid not null references profiles(id) on delete cascade,
  coin_id     text not null,                     -- CoinGecko coin id
  added_at    timestamptz not null default now(),
  primary key (profile_id, coin_id)
);

-- ── Wallet history (Helius) ──────────────────────────────────────────────
create table wallet_activity (
  id          bigint generated always as identity primary key,
  profile_id  uuid not null references profiles(id) on delete cascade,
  signature   text not null,
  ts          timestamptz not null,
  type        text not null,                     -- Helius tx type, e.g. SWAP, TRANSFER
  mints       text[] not null default '{}',
  coin_ids    text[] not null default '{}',
  usd_value   numeric,
  unique (profile_id, signature)
);
create index wallet_activity_profile_ts on wallet_activity (profile_id, ts desc);

-- ── CoinGecko caches and our own history ─────────────────────────────────
create table market_snapshots (
  id    bigint generated always as identity primary key,
  kind  text not null,                           -- e.g. 'global', 'categories', 'trending', 'price'
  key   text not null default '',                -- e.g. a coin id or category id
  ts    timestamptz not null default now(),
  data  jsonb not null
);
create index market_snapshots_lookup on market_snapshots (kind, key, ts desc);

-- Solana mint address -> CoinGecko coin id (from /coins/list?include_platform=true)
create table mint_map (
  mint        text primary key,
  coin_id     text not null,
  updated_at  timestamptz not null default now()
);
create index mint_map_coin on mint_map (coin_id);

-- CoinGecko coin id -> its categories (from /coins/{id})
create table coin_categories (
  coin_id     text primary key,
  categories  text[] not null default '{}',
  updated_at  timestamptz not null default now()
);

-- ── Conviction Ledger ────────────────────────────────────────────────────
create table calls (
  id                      uuid primary key default gen_random_uuid(),
  profile_id              uuid not null references profiles(id) on delete cascade,
  coin_id                 text not null,
  direction               text not null check (direction in ('up','down','outperform')),
  target_pct              numeric not null,
  deadline_days           int  not null check (deadline_days in (7, 14, 30)),
  benchmark_id            text not null,
  -- locked by the server at creation from /simple/price
  entry_price             numeric not null,
  benchmark_entry_price   numeric not null,
  entry_ts                timestamptz not null,
  deadline_at             timestamptz not null,
  created_at              timestamptz not null default now(),
  -- filled once, at resolution, from /market_chart/range
  status                  text not null default 'open' check (status in ('open','resolved')),
  exit_price              numeric,
  benchmark_exit_price    numeric,
  exit_ts                 timestamptz,
  asset_return            numeric,
  benchmark_return        numeric,
  hit                     boolean,
  beat_benchmark          boolean,
  resolved_at             timestamptz
);
create index calls_profile on calls (profile_id, created_at desc);
create index calls_open_deadline on calls (deadline_at) where status = 'open';

-- A call can never be edited after creation. The only allowed update is the
-- one-time resolution (open -> resolved, filling the result columns).
create or replace function calls_guard() returns trigger language plpgsql as $$
begin
  -- 1. Moving a call to another profile (guest -> wallet merge) is the only
  --    change allowed on a resolved call, and it must change nothing else.
  if new.profile_id is distinct from old.profile_id then
    if (to_jsonb(new) - 'profile_id') is distinct from (to_jsonb(old) - 'profile_id') then
      raise exception 'call %: a profile move cannot change anything else', old.id;
    end if;
    return new;
  end if;
  -- 2. The terms of a call are locked forever.
  if (new.coin_id, new.direction, new.target_pct, new.deadline_days, new.benchmark_id,
      new.entry_price, new.benchmark_entry_price, new.entry_ts, new.deadline_at, new.created_at)
     is distinct from
     (old.coin_id, old.direction, old.target_pct, old.deadline_days, old.benchmark_id,
      old.entry_price, old.benchmark_entry_price, old.entry_ts, old.deadline_at, old.created_at) then
    raise exception 'call % is locked and cannot be edited', old.id;
  end if;
  -- 3. A resolved result is final.
  if old.status = 'resolved' then
    raise exception 'call % is resolved and cannot be changed', old.id;
  end if;
  if new.status = 'resolved' and now() < old.deadline_at then
    raise exception 'call % cannot be resolved before its deadline', old.id;
  end if;
  return new;
end $$;

create trigger calls_guard before update on calls
  for each row execute function calls_guard();

-- ── Share cards ──────────────────────────────────────────────────────────
create table mirror_cards (
  id          uuid primary key default gen_random_uuid(),
  profile_id  uuid not null references profiles(id) on delete cascade,
  kind        text not null,                     -- e.g. 'dna', 'best_call'
  data        jsonb not null,
  created_at  timestamptz not null default now()
);

-- ── Row Level Security: on everywhere, no policies ───────────────────────
alter table profiles          enable row level security;
alter table profile_types     enable row level security;
alter table interests         enable row level security;
alter table watchlist         enable row level security;
alter table wallet_activity   enable row level security;
alter table market_snapshots  enable row level security;
alter table mint_map          enable row level security;
alter table coin_categories   enable row level security;
alter table calls             enable row level security;
alter table mirror_cards      enable row level security;
