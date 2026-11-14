-- DealerDAO — початкова схема бази даних.
-- Запустіть у Supabase SQL Editor (або через CLI) ДО першого деплою.

-- =========================================================================
-- profiles — профіль гравця, прив'язаний до auth.users (1:1).
-- =========================================================================
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null,
  country text not null default '',
  us_state text,                       -- 2-літерний код штату США (лише якщо country='US')
  balance_usdt numeric(18,2) not null default 0,
  tier text not null default 'tier_0', -- tier_0 | tier_1 | tier_2
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.profiles is 'Профіль гравця, прив''язаний до Supabase Auth users.';

-- =========================================================================
-- dealers — розширення профілю для дилерів.
-- =========================================================================
create table public.dealers (
  id uuid primary key references public.profiles (id) on delete cascade,
  guarantee_deposit_usdt numeric(18,2) not null default 0,
  status text not null default 'pending', -- pending | active | suspended | banned
  rating numeric(3,1) not null default 0,
  games_played int not null default 0,
  created_at timestamptz not null default now()
);
comment on table public.dealers is 'Статус дилера, гарантійний депозит і рейтинг.';

-- =========================================================================
-- rooms — ігрові кімнати (читаються всіма; пише лише власник-дилер).
-- =========================================================================
create table public.rooms (
  id text primary key,
  dealer_id uuid references public.dealers (id) on delete cascade,
  title text not null,
  game_type text not null,              -- blackjack | roulette | baccarat | poker
  dealer_name text not null,
  icon text not null default '🃏',
  cv_score text not null default 'CV 99%',
  health_status text not null default 'healthy', -- healthy | watch | low
  health_pct int not null default 100,
  bankroll_usdt numeric(18,2) not null default 0,
  min_bet numeric(18,2) not null default 0,
  max_bet numeric(18,2) not null default 0,
  is_live boolean not null default false,
  created_at timestamptz not null default now()
);
comment on table public.rooms is 'Ігрові кімнати: банкрол, ліміти, здоров''я банку.';

-- =========================================================================
-- transactions — депозити/виведення (пишуться лише сервером).
-- =========================================================================
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null,                   -- deposit | withdrawal
  amount_usdt numeric(18,2) not null,
  method text,                          -- card | apple_pay | usdt
  status text not null default 'pending', -- pending | completed | failed
  created_at timestamptz not null default now()
);
comment on table public.transactions is 'Фінансові операції. Створюються ЛИШЕ серверною функцією.';

-- =========================================================================
-- kyc_status — стан прогресивної верифікації.
-- =========================================================================
create table public.kyc_status (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  level int not null default 0,         -- 0 | 1 (basic) | 2 (KYC) | 3 (Source of Funds)
  provider text,                        -- sumsub | onfido
  status text not null default 'none',  -- none | pending | approved | rejected
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
comment on table public.kyc_status is 'Прогресивна KYC-верифікація (Level 1/2/3).';

-- =========================================================================
-- legal_acceptance_log — журнал прийняття юридичних документів.
-- =========================================================================
create table public.legal_acceptance_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  document text not null,               -- terms | privacy | aml | responsible | dealer_agreement | cookies
  version text not null default '2026-10-29',
  accepted_at timestamptz not null default now()
);
comment on table public.legal_acceptance_log is 'Журнал прийняття юр. документів користувачем.';

-- =========================================================================
-- Row Level Security — вмикаємо на кожній таблиці.
-- =========================================================================
alter table public.profiles enable row level security;
alter table public.dealers enable row level security;
alter table public.rooms enable row level security;
alter table public.transactions enable row level security;
alter table public.kyc_status enable row level security;
alter table public.legal_acceptance_log enable row level security;

-- profiles: користувач читає/оновлює лише власний рядок.
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);

-- dealers: дилер бачить лише себе (читання), створення власного рядка.
create policy "dealers_select_own" on public.dealers for select using (auth.uid() = id);
create policy "dealers_insert_own" on public.dealers for insert with check (auth.uid() = id);
create policy "dealers_update_own" on public.dealers for update using (auth.uid() = id);

-- rooms: кімнати читаються всіма; писати може лише власник-дилер.
create policy "rooms_select_all" on public.rooms for select using (true);
create policy "rooms_insert_own" on public.rooms for insert with check (auth.uid() = dealer_id);
create policy "rooms_update_own" on public.rooms for update using (auth.uid() = dealer_id);

-- transactions: лише власник може читати свої операції; запис — лише сервер
-- (service_role обходить RLS; клієнтський anon-ключ писати не може).
create policy "transactions_select_own" on public.transactions for select using (auth.uid() = user_id);

-- kyc_status: користувач бачить лише свій статус.
create policy "kyc_select_own" on public.kyc_status for select using (auth.uid() = user_id);

-- legal_acceptance_log: користувач бачить лише свої записи; запис — сервер.
create policy "legal_select_own" on public.legal_acceptance_log for select using (auth.uid() = user_id);
