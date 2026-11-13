# Wallet & Fiat On-Ramp Implementation Guide

## Status: Partial Implementation

### ✅ Completed

1. **Email Redirect Fix** (`src/lib/api/auth.ts`)
   - Updated `signUp()` to include `emailRedirectTo: window.location.origin + '/'`
   - Updated `sendMagicLink()` to include `emailRedirectTo`
   - Updated `signInWithOAuth()` to use consistent redirect logic

2. **Wallet Types** (`src/types/wallet.ts`)
   - `Wallet` interface with id, user_id, wallet_address, network, balance_usdt, timestamps
   - `Transaction` interface with full AML-ready fields
   - Type exports: TransactionType, TransactionProvider, PaymentMethod, FiatCurrency, CryptoCurrency, TransactionStatus

3. **Wallet API** (`src/lib/api/wallet.ts`)
   - `ensureUserWallet(userId)` - Creates wallet if doesn't exist
   - `getWalletById(walletId)` - Fetch wallet by ID
   - `getUserWallet(userId)` - Fetch wallet by user ID
   - `subscribeToWalletBalance(userId, callback)` - Realtime balance updates
   - `createDepositTransaction()` - Create pending deposit
   - `createSandboxDeposit()` - Test deposits without real API
   - `getUserTransactions()` - Fetch user's transactions
   - `subscribeToTransactions()` - Realtime transaction updates
   - `buildOnramperUrl()`, `buildTransakUrl()`, `buildWertUrl()` - On-ramp widget builders
   - `isSandboxMode()` - Check if running in test mode

4. **Auth Store Updates** (`src/stores/authStore.ts`)
   - Added `wallet` store for Wallet | null
   - Added `transactions` store for Transaction[]
   - Added `balance` derived store
   - Added `setWalletData(wallet)` method
   - Added `setTransactions(transactions)` method
   - Updated `logout()` to clear wallet data

5. **Auth API Updates** (`src/lib/api/auth.ts`)
   - Added `loadWalletData(userId)` - Fetches wallet and sets up realtime subscriptions
   - Added `cleanupWalletSubscriptions()` - Cleans up on logout
   - Updated `signUp()` to load wallet data after registration
   - Updated `signIn()` to load wallet data after login
   - Updated `initSupabaseAuthListener()` to load wallet data on auth state change

6. **Deposit Constants** (`src/constants/deposit.ts`)
   - Removed hardcoded wallet address
   - Simplified for dynamic wallet addresses

### 📋 SQL Migration (To Apply in Supabase)

Create file: `supabase/migrations/0003_wallets_and_transactions.sql`

```sql
-- Tables
CREATE TABLE public.wallets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  wallet_address TEXT NOT NULL UNIQUE CHECK (wallet_address ~ '^0x[0-9a-fA-F]{40}$' OR wallet_address ~ '^0x[0-9a-fA-F]{42}$'),
  network TEXT NOT NULL DEFAULT 'polygon',
  balance_usdt NUMERIC(18, 2) NOT NULL DEFAULT 0.00 CHECK (balance_usdt >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TYPE public.transaction_type AS ENUM ('deposit', 'withdrawal');
CREATE TYPE public.transaction_provider AS ENUM ('onramper', 'wert', 'transak', 'direct_crypto', 'sandbox_faucet');
CREATE TYPE public.payment_method AS ENUM ('google_pay', 'card', 'crypto');
CREATE TYPE public.fiat_currency AS ENUM ('USD', 'EUR', 'GBP', 'CAD', 'AUD');
CREATE TYPE public.crypto_currency AS ENUM ('USDT', 'USDC', 'ETH', 'MATIC');
CREATE TYPE public.transaction_status AS ENUM ('pending', 'completed', 'failed');

CREATE TABLE public.transactions (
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

-- RLS Policies
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own wallet" ON public.wallets FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Service role full access to wallets" ON public.wallets FOR ALL USING (auth.jwt() ->> 'role' = 'service_role') WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own transactions" ON public.transactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create pending transactions" ON public.transactions FOR INSERT WITH CHECK (auth.uid() = user_id AND status = 'pending' AND type = 'deposit');
CREATE POLICY "Service role full access to transactions" ON public.transactions FOR ALL USING (auth.jwt() ->> 'role' = 'service_role') WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

-- RPC Functions
CREATE OR REPLACE FUNCTION public.ensure_user_wallet(p_user_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_wallet_id UUID;
  v_wallet_address TEXT;
BEGIN
  SELECT id INTO v_wallet_id FROM public.wallets WHERE user_id = p_user_id;
  IF v_wallet_id IS NOT NULL THEN RETURN v_wallet_id; END IF;
  SELECT '0x' || encode(digest(p_user_id::TEXT || 'dealerdao_salt', 'sha256'), 'hex') INTO v_wallet_address;
  v_wallet_address := substring(v_wallet_address FROM 1 FOR 42);
  INSERT INTO public.wallets (user_id, wallet_address, network, balance_usdt) VALUES (p_user_id, v_wallet_address, 'polygon', 0.00) RETURNING id INTO v_wallet_id;
  RETURN v_wallet_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.ensure_user_wallet(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_user_wallet(UUID) TO service_role;

CREATE OR REPLACE FUNCTION public.process_deposit_transaction(
  p_transaction_id UUID,
  p_tx_hash TEXT,
  p_crypto_amount NUMERIC(18, 8)
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_transaction RECORD;
  v_user_id UUID;
BEGIN
  SELECT t.*, w.user_id INTO v_transaction, v_user_id
  FROM public.transactions t
  JOIN public.wallets w ON t.wallet_id = w.id
  WHERE t.id = p_transaction_id FOR UPDATE;
  IF v_transaction IS NULL THEN RAISE EXCEPTION 'Transaction not found'; END IF;
  IF v_transaction.status != 'pending' THEN RAISE EXCEPTION 'Transaction is not pending'; END IF;
  IF v_transaction.type != 'deposit' THEN RAISE EXCEPTION 'Only deposit transactions can be processed'; END IF;
  UPDATE public.transactions SET status = 'completed', tx_hash = p_tx_hash, crypto_amount = p_crypto_amount WHERE id = p_transaction_id;
  UPDATE public.wallets SET balance_usdt = balance_usdt + p_crypto_amount WHERE id = v_transaction.wallet_id;
  RETURN TRUE;
END;
$$;

GRANT EXECUTE ON FUNCTION public.process_deposit_transaction(UUID, TEXT, NUMERIC) TO service_role;

-- Trigger for auto-wallet creation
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

-- Indexes
CREATE INDEX idx_wallets_user_id ON public.wallets(user_id);
CREATE INDEX idx_transactions_user_id ON public.transactions(user_id);
CREATE INDEX idx_transactions_wallet_id ON public.transactions(wallet_id);
CREATE INDEX idx_transactions_status ON public.transactions(status);
```

### 🚀 Next Steps

1. **Apply the SQL migration** to your Supabase database using the SQL Editor
2. **Update DepositModal.svelte** to use the new wallet API
3. **Update UserNavActions.svelte** to display real balance (already partially done)
4. **Add environment variable** `PUBLIC_ONRAMP_API_KEY` in Netlify for production on-ramp

### 📦 Environment Variables Needed

```env
# Supabase (already configured)
PUBLIC_SUPABASE_URL=
