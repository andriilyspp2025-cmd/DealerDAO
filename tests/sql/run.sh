#!/usr/bin/env bash
# Disposable PostgreSQL integration test; never connects to Supabase.
set -euo pipefail
repo_dir="$(cd "$(dirname "$0")/../.." && pwd)"
container="dealerdao-sql-$$"
trap 'docker rm -f "$container" >/dev/null 2>&1 || true' EXIT
docker run -d --name "$container" -e POSTGRES_PASSWORD=local-test-only postgres:16-alpine >/dev/null
for attempt in {1..90}; do
  if docker exec "$container" pg_isready -h 127.0.0.1 -U postgres >/dev/null 2>&1; then break; fi
  sleep 1
done
sql() { docker exec -e PGPASSWORD=local-test-only -i "$container" psql -h 127.0.0.1 -U postgres -v ON_ERROR_STOP=1 "$@"; }
sql < "$repo_dir/tests/sql/bootstrap.sql"
sql < "$repo_dir/supabase/migrations/0001_init.sql"
sql < "$repo_dir/supabase/migrations/0002_auth_profiles.sql"
# Exercise an actual legacy deposit before upgrading the ledger.
sql <<'SQL'
INSERT INTO auth.users(id) VALUES ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
UPDATE public.profiles SET balance_usdt=17 WHERE id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
INSERT INTO public.transactions(user_id,kind,amount_usdt,method,status)
VALUES('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','deposit',17,'card','completed');
SQL
sql < "$repo_dir/supabase/migrations/0003_wallets_and_transactions.sql"
sql <<'SQL'
DO $$ BEGIN
 ASSERT (SELECT balance_usdt=17 FROM public.wallets WHERE user_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),'legacy funds preserved';
 ASSERT (SELECT crypto_amount=17 AND payment_method='card' AND status='completed' FROM public.transactions WHERE user_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),'legacy history preserved';
END $$;
-- Keep the existing deterministic backfill fixture isolated.
DELETE FROM public.transactions;
DELETE FROM public.legacy_transactions_0001;
DELETE FROM auth.users WHERE id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
SQL
# A real pre-upgrade row exercises backfill and preserves existing active funds.
sql <<'SQL'
INSERT INTO auth.users(id) VALUES ('11111111-1111-4111-8111-111111111111');
UPDATE public.wallets SET balance_usdt = 42;
SQL
sql < "$repo_dir/supabase/migrations/0004_dual_wallets_and_coinflip.sql"
sql <<'SQL'
DO $$ BEGIN
  ASSERT (SELECT balance_usdt = 42 AND unsettled_delta_usdt = 42 AND loss_wallet_address IS NOT NULL FROM public.wallets), 'legacy wallet backfill';
END $$;
UPDATE public.house_treasury SET balance_usdt = 99999;
SQL
sql < "$repo_dir/supabase/migrations/0004_dual_wallets_and_coinflip.sql"
sql <<'SQL'
DO $$ BEGIN ASSERT (SELECT balance_usdt = 99999 FROM public.house_treasury), 'rerun must not reset treasury'; END $$;
UPDATE public.house_treasury SET balance_usdt = 100000;
SQL
sql < "$repo_dir/supabase/migrations/0005_hd_wallet_custody.sql"
sql < "$repo_dir/supabase/migrations/0005_hd_wallet_custody.sql"
sql < "$repo_dir/supabase/migrations/0006_restore_signup_profile.sql"
sql < "$repo_dir/supabase/migrations/0006_restore_signup_profile.sql"
sql < "$repo_dir/tests/sql/dual-wallets.sql"
# Two independent connections reuse one commitment; only one may spend it.
sql <<'SQL'
UPDATE public.house_treasury SET balance_usdt = 100000;
UPDATE public.wallets SET balance_usdt = 100, loss_pool_usdt = 0
WHERE user_id = '11111111-1111-4111-8111-111111111111';
SQL
commitment="$(sql -Atc "SELECT server_seed_hash FROM public.coin_flip_seeds WHERE user_id = '11111111-1111-4111-8111-111111111111'")"
round_count="$(sql -Atc 'SELECT count(*) FROM public.game_rounds')"
flip() {
  sql -v commitment="$commitment" <<'SQL'
SELECT set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', false);
SELECT public.play_coin_flip('11111111-1111-4111-8111-111111111111', 10, 'heads', :'commitment');
SQL
}
flip > /tmp/"$container"-first.log 2>&1 & first=$!
flip > /tmp/"$container"-second.log 2>&1 & second=$!
first_status=0; second_status=0
wait "$first" || first_status=$?
wait "$second" || second_status=$?
if [[ "$first_status" == "$second_status" ]]; then
  cat /tmp/"$container"-first.log /tmp/"$container"-second.log
  exit 1
fi
sql -v expected="$((round_count + 1))" <<'SQL'
SELECT count(*) = :expected AS one_new_round FROM public.game_rounds \gset
\if :one_new_round
  SELECT 'concurrent commitment replay rejected' AS result;
\else
  \quit 1
\endif
SQL
rm /tmp/"$container"-first.log /tmp/"$container"-second.log

sql <<'SQL'
INSERT INTO auth.users(id, raw_user_meta_data) VALUES
('33333333-3333-4333-8333-333333333333', '{"nickname":"TEast","country":"US","us_state":"CT","accepted_terms":"true"}');
DO $$ BEGIN
  ASSERT (SELECT nickname = 'TEast' AND country = 'US' AND us_state = 'CT' FROM public.profiles WHERE id = '33333333-3333-4333-8333-333333333333'), 'signup profile metadata';
  ASSERT (SELECT count(*) = 1 FROM public.wallets WHERE user_id = '33333333-3333-4333-8333-333333333333'), 'signup creates one wallet';
  ASSERT (SELECT count(*) = 3 FROM public.legal_acceptance_log WHERE user_id = '33333333-3333-4333-8333-333333333333'), 'legal log not duplicated';
END $$;
SQL

sql < "$repo_dir/supabase/migrations/0007_real_gateway_and_onchain_deposits.sql"
sql < "$repo_dir/supabase/migrations/0007_real_gateway_and_onchain_deposits.sql"
sql < "$repo_dir/tests/sql/deposits.sql"

sql < "$repo_dir/supabase/migrations/0008_real_polygon_withdrawals.sql"
sql < "$repo_dir/supabase/migrations/0008_real_polygon_withdrawals.sql"
sql < "$repo_dir/tests/sql/withdrawals.sql"

sql < "$repo_dir/supabase/migrations/0009_live_rooms_and_tournaments.sql"
sql < "$repo_dir/supabase/migrations/0009_live_rooms_and_tournaments.sql"
sql < "$repo_dir/supabase/migrations/0010_codebase_audit_hardening.sql"
sql < "$repo_dir/supabase/migrations/0010_codebase_audit_hardening.sql"
sql < "$repo_dir/tests/sql/live_room_settlement.sql"
sql < "$repo_dir/tests/sql/live_math_vectors.sql"

sql < "$repo_dir/tests/sql/withdrawals.sql"
sql < "$repo_dir/tests/sql/audit_hardening.sql"

# Simultaneous withdrawals must reserve from the same locked wallet only once.
sql <<'SQL'
UPDATE public.wallets SET balance_usdt=100 WHERE user_id='11111111-1111-4111-8111-111111111111';
SQL
reserve() {
 sql <<'SQL'
BEGIN;
SET LOCAL statement_timeout='5s';
SELECT public.prepare_withdrawal_transaction('11111111-1111-4111-8111-111111111111','0x8888888888888888888888888888888888888888',60,gen_random_uuid());
SELECT pg_sleep(0.2);
COMMIT;
SQL
}
reserve > /tmp/"$container"-first.log 2>&1 & first=$!
reserve > /tmp/"$container"-second.log 2>&1 & second=$!
first_status=0; second_status=0
wait "$first" || first_status=$?
wait "$second" || second_status=$?
if [[ "$first_status" == "$second_status" ]]; then
 cat /tmp/"$container"-first.log /tmp/"$container"-second.log
 exit 1
fi
sql <<'SQL'
DO $$ BEGIN
 ASSERT (SELECT balance_usdt=40 AND unsettled_delta_usdt=balance_usdt-onchain_settled_usdt FROM public.wallets WHERE user_id='11111111-1111-4111-8111-111111111111'),'concurrent withdrawals cannot overspend';
END $$;
SQL
rm /tmp/"$container"-first.log /tmp/"$container"-second.log

# Migration 0011 must preserve all money, even when an old sandbox flag is enabled.
sql <<'SQL'
UPDATE public.deposit_configuration SET sandbox_enabled=false WHERE id=1;
CREATE TABLE public._micro_room_snapshot AS SELECT id,dealer_bankroll_usdt FROM public.rooms;
CREATE TABLE public._micro_house_snapshot AS SELECT balance_usdt,dealer_clearing_liability_usdt FROM public.house_treasury WHERE id=1;
CREATE TABLE public._micro_wallet_snapshot AS SELECT id,balance_usdt,loss_pool_usdt,onchain_settled_usdt,unsettled_delta_usdt FROM public.wallets;
SQL
sql < "$repo_dir/supabase/migrations/0011_micro_limits_and_rpc_resilience.sql"
# Manual funding must refuse to run without a deliberate sandbox opt-in.
if sql < "$repo_dir/supabase/manual/sandbox_seed.sql" > /tmp/"$container"-sandbox.log 2>&1; then
 cat /tmp/"$container"-sandbox.log
 exit 1
fi
[[ "$(< "/tmp/$container-sandbox.log")" == *"Sandbox room funding disabled"* ]]
rm /tmp/"$container"-sandbox.log
sql <<'SQL'
UPDATE public.deposit_configuration SET sandbox_enabled=true WHERE id=1;
SQL
sql < "$repo_dir/supabase/migrations/0011_micro_limits_and_rpc_resilience.sql"
sql <<'SQL'
DO $$ BEGIN
 ASSERT to_regprocedure('public.seed_sandbox_room_bankrolls()') IS NULL,'0011 installs no seeding helper';
 ASSERT NOT EXISTS(SELECT 1 FROM public.rooms r JOIN public._micro_room_snapshot s USING(id) WHERE r.dealer_bankroll_usdt<>s.dealer_bankroll_usdt),'0011 never credits rooms, with either flag value';
 ASSERT (SELECT balance_usdt FROM public.house_treasury WHERE id=1)=(SELECT balance_usdt FROM public._micro_house_snapshot),'0011 never credits treasury';
 ASSERT (SELECT dealer_clearing_liability_usdt FROM public.house_treasury WHERE id=1)=(SELECT dealer_clearing_liability_usdt FROM public._micro_house_snapshot),'0011 never changes clearing liability';
 ASSERT NOT EXISTS(SELECT 1 FROM public.wallets w JOIN public._micro_wallet_snapshot s USING(id) WHERE ROW(w.balance_usdt,w.loss_pool_usdt,w.onchain_settled_usdt,w.unsettled_delta_usdt) IS DISTINCT FROM ROW(s.balance_usdt,s.loss_pool_usdt,s.onchain_settled_usdt,s.unsettled_delta_usdt)),'0011 never credits players';
END $$;
SQL
# Only the disposable test harness executes these separate manual fixtures.
sql < "$repo_dir/supabase/manual/sandbox_seed.sql"
sql < "$repo_dir/supabase/manual/sandbox_seed.sql"
sql < "$repo_dir/tests/sql/micro_limits.sql"
sql < "$repo_dir/supabase/migrations/0011_micro_limits_and_rpc_resilience.sql"
sql <<'SQL'
DO $$ BEGIN
 ASSERT NOT EXISTS(SELECT 1 FROM public.rooms r JOIN public._micro_room_snapshot s USING(id) WHERE r.dealer_bankroll_usdt<>s.dealer_bankroll_usdt),'0011 rerun preserves post-game reserves';
 ASSERT (SELECT balance_usdt FROM public.house_treasury WHERE id=1)=(SELECT balance_usdt FROM public._micro_house_snapshot),'0011 rerun preserves treasury';
 ASSERT (SELECT dealer_clearing_liability_usdt FROM public.house_treasury WHERE id=1)=(SELECT dealer_clearing_liability_usdt FROM public._micro_house_snapshot),'0011 rerun preserves clearing liability';
 ASSERT NOT EXISTS(SELECT 1 FROM public.wallets w JOIN public._micro_wallet_snapshot s USING(id) WHERE ROW(w.balance_usdt,w.loss_pool_usdt,w.onchain_settled_usdt,w.unsettled_delta_usdt) IS DISTINCT FROM ROW(s.balance_usdt,s.loss_pool_usdt,s.onchain_settled_usdt,s.unsettled_delta_usdt)),'0011 rerun preserves player funds';
 ASSERT NOT EXISTS(SELECT 1 FROM public.wallets WHERE unsettled_delta_usdt<>balance_usdt-onchain_settled_usdt),'all final deltas consistent';
 ASSERT NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.prosecdef AND NOT coalesce(p.proconfig @> ARRAY['search_path=pg_catalog, public, extensions'],false)),'0011 preserves hardened definer paths';
END $$;
UPDATE public.deposit_configuration SET sandbox_enabled=false WHERE id=1;
DROP TABLE public._micro_room_snapshot,public._micro_house_snapshot,public._micro_wallet_snapshot;
SQL
