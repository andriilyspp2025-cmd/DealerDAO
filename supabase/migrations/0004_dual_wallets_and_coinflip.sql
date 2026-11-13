-- Dual vaults and atomic book-balance coin flip. Safe to re-run in SQL Editor.
-- These deterministic addresses are placeholders, NOT derived HD custody keys.
-- The initial house balance is demonstration liquidity, not an on-chain deposit.
BEGIN;
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

ALTER TABLE public.wallets
  ADD COLUMN IF NOT EXISTS derivation_index SERIAL,
  ADD COLUMN IF NOT EXISTS loss_wallet_address TEXT UNIQUE
    CHECK (loss_wallet_address ~ '^0x[0-9a-fA-F]{40}$'),
  ADD COLUMN IF NOT EXISTS loss_pool_usdt NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (loss_pool_usdt >= 0),
  ADD COLUMN IF NOT EXISTS onchain_settled_usdt NUMERIC(18,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS unsettled_delta_usdt NUMERIC(18,2) NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX IF NOT EXISTS wallets_derivation_index_key ON public.wallets(derivation_index);
UPDATE public.wallets SET loss_wallet_address = '0x' || substring(
  md5(user_id::TEXT || 'dealerdao_loss_vault_1') || md5(user_id::TEXT || 'dealerdao_loss_vault_2') FROM 1 FOR 40)
WHERE loss_wallet_address IS NULL;
ALTER TABLE public.wallets ALTER COLUMN loss_wallet_address SET NOT NULL;
-- Do not invent settled chain funds for existing book balances.
UPDATE public.wallets SET unsettled_delta_usdt = balance_usdt - onchain_settled_usdt
WHERE unsettled_delta_usdt IS DISTINCT FROM balance_usdt - onchain_settled_usdt;

CREATE OR REPLACE FUNCTION public.sync_wallet_book_delta() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  NEW.unsettled_delta_usdt := NEW.balance_usdt - NEW.onchain_settled_usdt;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS sync_wallet_book_delta ON public.wallets;
CREATE TRIGGER sync_wallet_book_delta BEFORE INSERT OR UPDATE ON public.wallets
FOR EACH ROW EXECUTE FUNCTION public.sync_wallet_book_delta();

CREATE OR REPLACE FUNCTION public.ensure_user_wallet(p_user_id UUID) RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE v_id UUID;
BEGIN
  IF p_user_id IS NULL OR
     (auth.uid() IS DISTINCT FROM p_user_id AND
      COALESCE(auth.role(), '') <> 'service_role' AND pg_trigger_depth() = 0) THEN
    RAISE EXCEPTION 'Wallet ownership required' USING ERRCODE = '42501';
  END IF;
  SELECT id INTO v_id FROM public.wallets WHERE user_id = p_user_id;
  IF v_id IS NOT NULL THEN RETURN v_id; END IF;
  INSERT INTO public.wallets(user_id, wallet_address, loss_wallet_address, network)
  VALUES (p_user_id,
    '0x' || substring(encode(sha256(convert_to(p_user_id::TEXT || 'dealerdao_salt', 'UTF8')), 'hex') FROM 1 FOR 40),
    '0x' || substring(md5(p_user_id::TEXT || 'dealerdao_loss_vault_1') || md5(p_user_id::TEXT || 'dealerdao_loss_vault_2') FROM 1 FOR 40),
    'polygon')
  ON CONFLICT (user_id) DO NOTHING;
  SELECT id INTO STRICT v_id FROM public.wallets WHERE user_id = p_user_id;
  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.ensure_user_wallet(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ensure_user_wallet(UUID) TO authenticated, service_role;

CREATE TABLE IF NOT EXISTS public.house_treasury (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  wallet_address TEXT NOT NULL CHECK (wallet_address ~ '^0x[0-9a-fA-F]{40}$'),
  balance_usdt NUMERIC(18,2) NOT NULL DEFAULT 100000.00 CHECK (balance_usdt >= 0)
);
INSERT INTO public.house_treasury(id, wallet_address)
VALUES (1, '0x' || substring(md5('dealerdao_house_treasury_1') || md5('dealerdao_house_treasury_2') FROM 1 FOR 40))
ON CONFLICT (id) DO NOTHING; -- Never reset house liquidity on a migration rerun.
ALTER TABLE public.house_treasury ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS house_treasury_read ON public.house_treasury;
CREATE POLICY house_treasury_read ON public.house_treasury FOR SELECT TO authenticated USING (true);
REVOKE ALL ON public.house_treasury FROM anon, authenticated;
GRANT SELECT ON public.house_treasury TO authenticated;

CREATE TABLE IF NOT EXISTS public.game_rounds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE CASCADE,
  game_type TEXT NOT NULL CHECK (game_type IN ('coin_flip', 'dealer_table')),
  bet_amount NUMERIC(18,2) NOT NULL CHECK (bet_amount >= 1),
  choice TEXT NOT NULL CHECK (choice IN ('heads', 'tails')),
  outcome TEXT NOT NULL CHECK (outcome IN ('heads', 'tails')),
  won BOOLEAN NOT NULL,
  payout_total NUMERIC(18,2) NOT NULL CHECK (payout_total >= 0),
  paid_from_loss_pool NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (paid_from_loss_pool >= 0),
  paid_from_house NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (paid_from_house >= 0),
  server_seed_hash TEXT NOT NULL,
  server_seed TEXT NOT NULL, -- Only revealed seeds belong in this owner-readable log.
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (won = (choice = outcome)),
  CHECK (payout_total = CASE WHEN won THEN bet_amount * 2 ELSE 0 END),
  CHECK (paid_from_loss_pool + paid_from_house = CASE WHEN won THEN bet_amount ELSE 0 END)
);
CREATE INDEX IF NOT EXISTS game_rounds_user_created ON public.game_rounds(user_id, created_at DESC);
ALTER TABLE public.game_rounds ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS game_rounds_read_own ON public.game_rounds;
CREATE POLICY game_rounds_read_own ON public.game_rounds FOR SELECT TO authenticated USING (auth.uid() = user_id);
REVOKE ALL ON public.game_rounds FROM anon, authenticated;
GRANT SELECT ON public.game_rounds TO authenticated;

-- Reuse the existing deposit/withdrawal enums for completed NET book movements.
-- game_round_id distinguishes these from external deposits and withdrawals.
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS game_round_id UUID
  REFERENCES public.game_rounds(id);
CREATE UNIQUE INDEX IF NOT EXISTS transactions_game_round_key ON public.transactions(game_round_id)
WHERE game_round_id IS NOT NULL;

-- Unrevealed server seeds must never be exposed through the public API.
CREATE TABLE IF NOT EXISTS public.coin_flip_seeds (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  server_seed TEXT NOT NULL,
  server_seed_hash TEXT NOT NULL
);
ALTER TABLE public.coin_flip_seeds ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.coin_flip_seeds FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_coin_flip_commitment(p_user_id UUID) RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, extensions AS $$
DECLARE v_seed TEXT; v_hash TEXT;
BEGIN
  IF p_user_id IS NULL OR auth.uid() IS DISTINCT FROM p_user_id THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  v_seed := encode(gen_random_bytes(32), 'hex');
  INSERT INTO public.coin_flip_seeds(user_id, server_seed, server_seed_hash)
  VALUES (p_user_id, v_seed, encode(sha256(convert_to(v_seed, 'UTF8')), 'hex'))
  ON CONFLICT (user_id) DO NOTHING;
  SELECT server_seed_hash INTO STRICT v_hash FROM public.coin_flip_seeds WHERE user_id = p_user_id;
  RETURN v_hash;
END $$;
REVOKE ALL ON FUNCTION public.get_coin_flip_commitment(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_coin_flip_commitment(UUID) TO authenticated;

-- Optional fourth argument preserves three-argument calls and lets the browser
-- bind the bet to the commitment it actually saw before submitting.
CREATE OR REPLACE FUNCTION public.play_coin_flip(
  p_user_id UUID, p_bet_amount NUMERIC, p_choice TEXT,
  p_expected_seed_hash TEXT DEFAULT NULL
) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, extensions AS $$
DECLARE
  v_wallet public.wallets%ROWTYPE;
  v_house public.house_treasury%ROWTYPE;
  v_seed public.coin_flip_seeds%ROWTYPE;
  v_next TEXT;
  v_outcome TEXT;
  v_won BOOLEAN;
  v_loss NUMERIC(18,2) := 0;
  v_house_paid NUMERIC(18,2) := 0;
  v_round UUID := gen_random_uuid();
BEGIN
  IF p_user_id IS NULL OR auth.uid() IS DISTINCT FROM p_user_id THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  IF p_bet_amount IS NULL OR p_bet_amount::TEXT IN ('NaN', 'Infinity', '-Infinity') OR
     p_bet_amount < 1 OR p_bet_amount > 9999999999999999.99 OR p_bet_amount <> round(p_bet_amount, 2) THEN
    RAISE EXCEPTION 'Bet must be at least 1 USDT with at most two decimal places';
  END IF;
  IF p_choice IS NULL OR p_choice NOT IN ('heads', 'tails') THEN RAISE EXCEPTION 'Choose heads or tails'; END IF;
  PERFORM public.ensure_user_wallet(p_user_id);
  -- All rounds acquire locks in this order; no outcome is consumed on rejection.
  SELECT * INTO STRICT v_wallet FROM public.wallets WHERE user_id = p_user_id FOR UPDATE;
  SELECT * INTO STRICT v_house FROM public.house_treasury WHERE id = 1 FOR UPDATE;
  IF v_wallet.balance_usdt < p_bet_amount THEN RAISE EXCEPTION 'Insufficient active balance'; END IF;
  IF v_wallet.loss_pool_usdt + v_house.balance_usdt < p_bet_amount THEN RAISE EXCEPTION 'Insufficient payout liquidity'; END IF;
  PERFORM public.get_coin_flip_commitment(p_user_id);
  SELECT * INTO STRICT v_seed FROM public.coin_flip_seeds WHERE user_id = p_user_id FOR UPDATE;
  IF p_expected_seed_hash IS NOT NULL AND p_expected_seed_hash IS DISTINCT FROM v_seed.server_seed_hash THEN
    RAISE EXCEPTION 'Commitment changed; refresh before betting';
  END IF;
  -- A hidden random 256-bit seed fixes the outcome before the choice is made.
  -- Verification: SHA256(UTF8(seed)) = commitment;
  -- first byte of SHA256(UTF8(seed || ':outcome')) even => heads, odd => tails.
  v_outcome := CASE WHEN get_byte(sha256(convert_to(v_seed.server_seed || ':outcome', 'UTF8')), 0) % 2 = 0 THEN 'heads' ELSE 'tails' END;
  v_won := p_choice = v_outcome;
  IF v_won THEN
    v_loss := LEAST(v_wallet.loss_pool_usdt, p_bet_amount);
    v_house_paid := p_bet_amount - v_loss;
    UPDATE public.wallets SET balance_usdt = balance_usdt + p_bet_amount,
      loss_pool_usdt = loss_pool_usdt - v_loss WHERE id = v_wallet.id RETURNING * INTO v_wallet;
    UPDATE public.house_treasury SET balance_usdt = balance_usdt - v_house_paid WHERE id = 1 RETURNING * INTO v_house;
  ELSE
    UPDATE public.wallets SET balance_usdt = balance_usdt - p_bet_amount,
      loss_pool_usdt = loss_pool_usdt + p_bet_amount WHERE id = v_wallet.id RETURNING * INTO v_wallet;
  END IF;
  INSERT INTO public.game_rounds(id, user_id, wallet_id, game_type, bet_amount, choice, outcome, won,
    payout_total, paid_from_loss_pool, paid_from_house, server_seed_hash, server_seed)
  VALUES (v_round, p_user_id, v_wallet.id, 'coin_flip', p_bet_amount, p_choice, v_outcome, v_won,
    CASE WHEN v_won THEN p_bet_amount * 2 ELSE 0 END, v_loss, v_house_paid, v_seed.server_seed_hash, v_seed.server_seed);
  INSERT INTO public.transactions(user_id, wallet_id, type, provider, payment_method,
    fiat_amount, fiat_currency, crypto_amount, crypto_currency, network, status, game_round_id)
  VALUES (p_user_id, v_wallet.id,
    (CASE WHEN v_won THEN 'deposit' ELSE 'withdrawal' END)::public.transaction_type,
    'direct_crypto', 'crypto', p_bet_amount, 'USD', p_bet_amount, 'USDT', v_wallet.network, 'completed', v_round);
  v_next := encode(gen_random_bytes(32), 'hex');
  UPDATE public.coin_flip_seeds SET server_seed = v_next,
    server_seed_hash = encode(sha256(convert_to(v_next, 'UTF8')), 'hex') WHERE user_id = p_user_id;
  RETURN jsonb_build_object('round_id', v_round, 'won', v_won, 'outcome', v_outcome,
    'bet_amount', p_bet_amount, 'payout_total', CASE WHEN v_won THEN p_bet_amount * 2 ELSE 0 END,
    'new_balance', v_wallet.balance_usdt, 'new_loss_pool', v_wallet.loss_pool_usdt,
    'paid_from_loss_pool', v_loss, 'paid_from_house', v_house_paid, 'house_balance', v_house.balance_usdt,
    'server_seed_hash', v_seed.server_seed_hash, 'server_seed', v_seed.server_seed,
    'next_server_seed_hash', encode(sha256(convert_to(v_next, 'UTF8')), 'hex'));
END $$;
REVOKE ALL ON FUNCTION public.play_coin_flip(UUID, NUMERIC, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.play_coin_flip(UUID, NUMERIC, TEXT, TEXT) TO authenticated;
COMMIT;
