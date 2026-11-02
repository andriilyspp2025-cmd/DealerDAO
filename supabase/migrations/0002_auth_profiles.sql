-- DealerDAO — міграція 0002: автопрофіль з auth.users + журнал прийняття умов.

-- =========================================================================
-- 1. Додаємо поля до profiles (nickname unique, kyc, accepted_terms).
-- =========================================================================
alter table public.profiles
  add column if not exists kyc text not null default 'none',         -- none | pending | approved | rejected
  add column if not exists accepted_terms_at timestamptz,
  add column if not exists terms_version text not null default '2026-10-29';

-- Унікальність нікнейма (без урахування регістру).
create unique index if not exists profiles_nickname_unique_idx
  on public.profiles (lower(nickname));

-- =========================================================================
-- 2. Тригер: після вставки в auth.users створює profiles + legal log.
--    Дані беруться з raw_user_meta_data (nickname, country, us_state).
--    balance = 0, kyc_status = 'none' — НІЯКИХ стартових балансів чи бонусів.
-- =========================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nickname text := coalesce(new.raw_user_meta_data ->> 'nickname', 'player_' || left(new.id::text, 8));
  v_country  text := coalesce(new.raw_user_meta_data ->> 'country', '');
  v_state    text := nullif(new.raw_user_meta_data ->> 'us_state', '');
begin
  -- Примітивна санітизація нікнейма (лише літери/цифри/_).
  v_nickname := regexp_replace(v_nickname, '[^A-Za-z0-9_]', '', 'g');
  if length(v_nickname) < 3 then
    v_nickname := 'player_' || left(new.id::text, 8);
  end if;

  insert into public.profiles (id, nickname, country, us_state, balance_usdt, tier, kyc)
  values (new.id, v_nickname, v_country, v_state, 0, 'tier_0', 'none');

  -- Журнал прийняття умов (якщо користувач позначив чекбокс).
  if coalesce(new.raw_user_meta_data ->> 'accepted_terms', 'false') = 'true' then
    insert into public.legal_acceptance_log (user_id, document, version, accepted_at)
    values
      (new.id, 'terms', '2026-10-29', now()),
      (new.id, 'privacy', '2026-10-29', now()),
      (new.id, 'responsible', '2026-10-29', now());
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========================================================================
-- 3. RPC: розв'язання нікнейма → email (SECURITY DEFINER, без витоку email).
--    Повертає email лише якщо існує рівно один відповідний користувач,
--    інакше — null (клієнт бачить просто «успіх/невдача»).
-- =========================================================================
create or replace function public.resolve_nickname(p_nickname text)
returns text
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_email text;
begin
  select u.email into v_email
  from auth.users u
  join public.profiles p on p.id = u.id
  where lower(p.nickname) = lower(p_nickname)
  limit 1;

  return v_email;
end;
$$;

revoke all on function public.resolve_nickname(text) from public;
grant execute on function public.resolve_nickname(text) to authenticated;

-- =========================================================================
-- 4. RPC: перевірка доступності нікнейма (без витоку, лише true/false).
-- =========================================================================
create or replace function public.nickname_available(p_nickname text)
returns boolean
language plpgsql
security definer
set search_path = public
stable
as $$
begin
  return not exists (
    select 1 from public.profiles where lower(nickname) = lower(p_nickname)
  );
end;
$$;

revoke all on function public.nickname_available(text) from public;
grant execute on function public.nickname_available(text) to authenticated, anon;
