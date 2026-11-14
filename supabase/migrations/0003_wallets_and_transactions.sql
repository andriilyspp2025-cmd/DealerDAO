-- Migration: Create wallets and transactions tables for Web3 Fiat On-Ramp
-- Version: 0003
-- Description: Adds wallet infrastructure with RLS policies and RPC functions

-- ============================================
-- WALLETS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS public.wallets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  wallet_address TEXT NOT NULL UNIQUE CHECK (
    wallet_address ~ '^0x[0-9a-fA-F]{40}$' OR wallet_address ~ '^0x[0-9a-fA-F]{42}$'
  ),
  network TEXT NOT NULL DEFAULT 'polygon',
  balance_usdt NUMERIC(18, 2) NOT NULL DEFAULT 0.00 CHECK (balance_usdt >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Update timestamp trigger
CREATE OR REPLACE FUNCTION update_wallet_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_wallet_updated_at
  BEFORE UPDATE ON public.wallets
  FOR EACH ROW
  EXECUTE FUNCTION update_wallet_updated_at();

-- Enable RLS
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own wallet"
  ON public.wallets
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Service role full access to wallets"
  ON public.wallets
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role')
  WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

-- ============================================
-- TRANSACTIONS TABLE
-- ============================================
CREATE TYPE public.transaction_type AS ENUM ('deposit', 'withdrawal');
CREATE TYPE public.transaction_provider AS ENUM ('onramper', 'wert', 'transak', 'direct_crypto', 'sandbox_faucet');
CREATE TYPE public.payment_method AS ENUM ('google_pay', 'card', 'crypto');
CREATE TYPE public.fiat_currency AS ENUM ('USD', 'EUR', 'GBP', 'CAD', 'AUD');
CREATE TYPE public.crypto_currency AS ENUM ('USDT', 'USDC', 'ETH', 'MATIC');
CREATE TYPE public.transaction_status AS ENUM ('pending', 'completed', 'failed');

-- 0001 shipped an earlier transaction shape. Preserve its rows in a private
-- archive, then migrate IDs, amounts and statuses into the wallet ledger.
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='transactions' AND column_name='kind') THEN
  ALTER TABLE public.transactions RENAME TO legacy_transactions_0001;
  REVOKE ALL ON public.legacy_transactions_0001 FROM PUBLIC,anon,authenticated;
 END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  wallet_id UUID NOT NULL REFERENCES public.wallets(id) ON DELETE CASCADE,
  type public.transaction_type NOT NULL,
  provider public.transaction_provider NOT NULL,
  payment_method public.payment_method NOT NULL,
  fiat_amount NUMERIC(18, 2) NOT NULL CHECK (fiat_amount > 0),
  fiat_currency public.fiat_currency NOT NULL DEFAULT 'USD',
  crypto_amount NUMERIC(18, 8) NOT NULL CHECK (crypto_amount > 0),
  crypto_currency public.crypto_currency NOT NULL DEFAULT 'USDT',
  network TEXT NOT NULL DEFAULT 'polygon',
  tx_hash TEXT,
  status public.transaction_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$ BEGIN
 IF to_regclass('public.legacy_transactions_0001') IS NOT NULL THEN
  INSERT INTO public.wallets(user_id,wallet_address,balance_usdt)
  SELECT id,'0x'||substr(encode(digest(id::TEXT||'dealerdao_salt','sha256'),'hex'),1,40),balance_usdt
  FROM public.profiles ON CONFLICT(user_id) DO NOTHING;
  INSERT INTO public.transactions(id,user_id,wallet_id,type,provider,payment_method,fiat_amount,crypto_amount,status,created_at)
  SELECT t.id,t.user_id,w.id,t.kind::public.transaction_type,'direct_crypto',
   (CASE WHEN t.method='card' THEN 'card' ELSE 'crypto' END)::public.payment_method,
   t.amount_usdt,t.amount_usdt,t.status::public.transaction_status,t.created_at
  FROM public.legacy_transactions_0001 t JOIN public.wallets w ON w.user_id=t.user_id
  ON CONFLICT(id) DO NOTHING;
 END IF;
END $$;

-- Enable RLS
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own transactions"
  ON public.transactions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create pending transactions"
  ON public.transactions
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND status = 'pending' AND type = 'deposit'
  );

CREATE POLICY "Service role full access to transactions"
  ON public.transactions
  FOR ALL USING (auth.jwt() ->> 'role' = 'service_role')
  WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

-- ============================================
-- RPC FUNCTIONS
-- ============================================

-- Ensure user has a wallet
CREATE OR REPLACE FUNCTION public.ensure_user_wallet(p_user_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wallet_id UUID;
  v_wallet_address TEXT;
BEGIN
  SELECT id INTO v_wallet_id FROM public.wallets WHERE user_id = p_user_id;
  IF v_wallet_id IS NOT NULL THEN RETURN v_wallet_id; END IF;
  SELECT '0x' || encode(digest(p_user_id::TEXT || 'dealerdao_salt', 'sha256'), 'hex') INTO v_wallet_address;
  v_wallet_address := substring(v_wallet_address FROM 1 FOR 42);
  INSERT INTO public.wallets (user_id, wallet_address, network, balance_usdt)
  VALUES (p_user_id, v_wallet_address, 'polygon', 0.00)
  RETURNING id INTO v_wallet_id;
  RETURN v_wallet_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.ensure_user_wallet(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_user_wallet(UUID) TO service_role;

-- Process deposit transaction
CREATE OR REPLACE FUNCTION public.process_deposit_transaction(
  p_transaction_id UUID,
  p_tx_hash TEXT,
  p_crypto_amount NUMERIC(18, 8)
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_transaction RECORD;
BEGIN
  SELECT t.*, w.user_id INTO v_transaction
  FROM public.transactions t
  JOIN public.wallets w ON t.wallet_id = w.id
  WHERE t.id = p_transaction_id FOR UPDATE;
  IF v_transaction IS NULL THEN RAISE EXCEPTION 'Transaction not found'; END IF;
  IF v_transaction.status != 'pending' THEN RAISE EXCEPTION 'Transaction is not pending'; END IF;
  IF v_transaction.type != 'deposit' THEN RAISE EXCEPTION 'Only deposit transactions can be processed'; END IF;
  UPDATE public.transactions
  SET status = 'completed', tx_hash = p_tx_hash, crypto_amount = p_crypto_amount
  WHERE id = p_transaction_id;
  UPDATE public.wallets
  SET balance_usdt = balance_usdt + p_crypto_amount
  WHERE id = v_transaction.wallet_id;
  RETURN TRUE;
END;
$$;

GRANT EXECUTE ON FUNCTION public.process_deposit_transaction(UUID, TEXT, NUMERIC) TO service_role;

-- Sandbox deposit helper
CREATE OR REPLACE FUNCTION public.create_sandbox_deposit(
  p_user_id UUID,
  p_wallet_id UUID,
  p_fiat_amount NUMERIC(18, 2),
  p_crypto_amount NUMERIC(18, 8)
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_transaction_id UUID;
BEGIN
  INSERT INTO public.transactions (
    user_id, wallet_id, type, provider, payment_method,
    fiat_amount, fiat_currency, crypto_amount, crypto_currency, network, status
  ) VALUES (
    p_user_id, p_wallet_id, 'deposit', 'sandbox_faucet', 'crypto',
    p_fiat_amount, 'USD', p_crypto_amount, 'USDT', 'polygon', 'pending'
  ) RETURNING id INTO v_transaction_id;
  PERFORM public.process_deposit_transaction(v_transaction_id, '0x' || encode(gen_random_bytes(32), 'hex'), p_crypto_amount);
  RETURN v_transaction_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_sandbox_deposit(UUID, UUID, NUMERIC, NUMERIC) TO authenticated;

-- ============================================
-- TRIGGERS
-- ============================================

-- Auto-create wallet on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  PERFORM public.ensure_user_wallet(NEW.id);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_wallet ON auth.users;
CREATE TRIGGER on_auth_user_created_wallet
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX idx_wallets_user_id ON public.wallets(user_id);
CREATE INDEX idx_transactions_user_id ON public.transactions(user_id);
CREATE INDEX idx_transactions_wallet_id ON public.transactions(wallet_id);
CREATE INDEX idx_transactions_status ON public.transactions(status);
CREATE INDEX idx_transactions_created_at ON public.transactions(created_at);
