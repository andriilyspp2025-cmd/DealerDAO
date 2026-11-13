BEGIN;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS settled_by_transaction_id UUID REFERENCES public.transactions(id);
-- Fail rather than silently discarding historical duplicate hashes.
CREATE UNIQUE INDEX IF NOT EXISTS transactions_chain_hash_unique ON public.transactions(lower(tx_hash)) WHERE tx_hash IS NOT NULL;
DROP POLICY IF EXISTS "Users can create pending transactions" ON public.transactions;
CREATE POLICY "Users can create pending transactions" ON public.transactions FOR INSERT TO authenticated
WITH CHECK(auth.uid()=user_id AND status='pending' AND type='deposit' AND provider='onramper'
 AND tx_hash IS NULL AND game_round_id IS NULL AND settled_by_transaction_id IS NULL AND network='polygon'
 AND EXISTS(SELECT 1 FROM public.wallets w WHERE w.id=wallet_id AND w.user_id=auth.uid()));
CREATE TABLE IF NOT EXISTS public.deposit_configuration(id INTEGER PRIMARY KEY CHECK(id=1), sandbox_enabled BOOLEAN NOT NULL DEFAULT false);
INSERT INTO public.deposit_configuration VALUES(1,false) ON CONFLICT DO NOTHING;
ALTER TABLE public.deposit_configuration ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.deposit_configuration FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.settle_verified_deposit(
 p_user_id UUID, p_tx_hash TEXT, p_crypto_amount NUMERIC, p_crypto_currency TEXT, p_transaction_id UUID DEFAULT NULL
) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE w public.wallets%ROWTYPE; t public.transactions%ROWTYPE; credit NUMERIC; tid UUID;
BEGIN
 IF p_tx_hash IS NULL OR p_tx_hash !~ '^0x[0-9a-fA-F]{64}$' OR p_crypto_currency IS NULL OR p_crypto_currency NOT IN ('USDT','USDC') OR
 p_crypto_amount IS NULL OR p_crypto_amount::TEXT IN ('NaN','Infinity','-Infinity') OR p_crypto_amount <= 0 OR p_crypto_amount <> trunc(p_crypto_amount,6) THEN RAISE EXCEPTION 'Invalid verified transfer'; END IF;
 credit := trunc(p_crypto_amount,2);
 IF credit < 0.01 THEN RAISE EXCEPTION 'Transfer below minimum credit of 0.01'; END IF;
 -- Same hash serializes across wallets and between gateway/direct delivery.
 PERFORM pg_advisory_xact_lock(hashtextextended(lower(p_tx_hash),0));
 SELECT * INTO STRICT w FROM public.wallets WHERE user_id=p_user_id FOR UPDATE;
 IF NOT w.is_hd_derived THEN RAISE EXCEPTION 'HD wallet required'; END IF;
 SELECT * INTO t FROM public.transactions WHERE lower(tx_hash)=lower(p_tx_hash);
 IF FOUND THEN
   IF t.user_id<>p_user_id OR t.crypto_currency::TEXT<>p_crypto_currency OR t.crypto_amount<>p_crypto_amount OR t.status<>'completed' THEN RAISE EXCEPTION 'Transfer already assigned'; END IF;
   IF p_transaction_id IS NOT NULL AND p_transaction_id<>t.id THEN
     UPDATE public.transactions SET status='completed',crypto_amount=p_crypto_amount,
       crypto_currency=p_crypto_currency::public.crypto_currency,settled_by_transaction_id=t.id
     WHERE id=p_transaction_id AND user_id=p_user_id AND wallet_id=w.id AND provider='onramper' AND type='deposit' AND status='pending';
   END IF;
   RETURN jsonb_build_object('credited',false,'amount',trunc(t.crypto_amount,2),'transaction_id',t.id);
 END IF;
 IF p_transaction_id IS NOT NULL THEN
   SELECT * INTO STRICT t FROM public.transactions WHERE id=p_transaction_id FOR UPDATE;
   IF t.user_id<>p_user_id OR t.wallet_id<>w.id OR t.type<>'deposit' OR t.provider<>'onramper' OR t.status<>'pending' OR t.game_round_id IS NOT NULL THEN RAISE EXCEPTION 'Invalid pending checkout'; END IF;
   UPDATE public.transactions SET tx_hash=lower(p_tx_hash), crypto_amount=p_crypto_amount, crypto_currency=p_crypto_currency::public.crypto_currency,status='completed' WHERE id=t.id RETURNING id INTO tid;
 ELSE
   INSERT INTO public.transactions(user_id,wallet_id,type,provider,payment_method,fiat_amount,crypto_amount,crypto_currency,network,status,tx_hash)
   VALUES(p_user_id,w.id,'deposit','direct_crypto','crypto',credit,p_crypto_amount,p_crypto_currency::public.crypto_currency,'polygon','completed',lower(p_tx_hash)) RETURNING id INTO tid;
 END IF;
 UPDATE public.wallets SET balance_usdt=balance_usdt+credit,onchain_settled_usdt=onchain_settled_usdt+credit WHERE id=w.id;
 RETURN jsonb_build_object('credited',true,'amount',credit,'transaction_id',tid);
END $$;
REVOKE ALL ON FUNCTION public.settle_verified_deposit(UUID,TEXT,NUMERIC,TEXT,UUID) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.settle_verified_deposit(UUID,TEXT,NUMERIC,TEXT,UUID) TO service_role;

CREATE OR REPLACE FUNCTION public.credit_verified_onchain_deposit(p_user_id UUID,p_tx_hash TEXT,p_crypto_amount NUMERIC,p_crypto_currency TEXT) RETURNS JSONB
LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,public AS $$ SELECT public.settle_verified_deposit(p_user_id,p_tx_hash,p_crypto_amount,p_crypto_currency) $$;
REVOKE ALL ON FUNCTION public.credit_verified_onchain_deposit(UUID,TEXT,NUMERIC,TEXT) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.credit_verified_onchain_deposit(UUID,TEXT,NUMERIC,TEXT) TO service_role;

CREATE OR REPLACE FUNCTION public.process_deposit_transaction(p_transaction_id UUID,p_tx_hash TEXT,p_crypto_amount NUMERIC) RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE t public.transactions%ROWTYPE; r JSONB;
BEGIN
 SELECT * INTO STRICT t FROM public.transactions WHERE id=p_transaction_id;
 r := public.settle_verified_deposit(t.user_id,p_tx_hash,p_crypto_amount,t.crypto_currency::TEXT,p_transaction_id);
 RETURN (r->>'credited')::BOOLEAN;
END $$;
REVOKE ALL ON FUNCTION public.process_deposit_transaction(UUID,TEXT,NUMERIC) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.process_deposit_transaction(UUID,TEXT,NUMERIC) TO service_role;

-- Demo credits must never become settled chain funds. Disabled by default.
CREATE OR REPLACE FUNCTION public.create_sandbox_deposit(p_user_id UUID,p_wallet_id UUID,p_fiat_amount NUMERIC,p_crypto_amount NUMERIC) RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE tid UUID;
BEGIN
 IF auth.uid() IS DISTINCT FROM p_user_id OR NOT coalesce((SELECT sandbox_enabled FROM public.deposit_configuration WHERE id=1),false) THEN RAISE EXCEPTION 'Sandbox deposits disabled'; END IF;
 IF p_fiat_amount IS NULL OR p_crypto_amount IS NULL OR p_fiat_amount::TEXT IN ('NaN','Infinity','-Infinity') OR p_crypto_amount::TEXT IN ('NaN','Infinity','-Infinity') OR p_fiat_amount<=0 OR p_crypto_amount<=0 THEN RAISE EXCEPTION 'Invalid amount'; END IF;
 PERFORM 1 FROM public.wallets WHERE id=p_wallet_id AND user_id=p_user_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Wallet ownership required'; END IF;
 INSERT INTO public.transactions(user_id,wallet_id,type,provider,payment_method,fiat_amount,crypto_amount,status)
 VALUES(p_user_id,p_wallet_id,'deposit','sandbox_faucet','crypto',p_fiat_amount,p_crypto_amount,'completed') RETURNING id INTO tid;
 UPDATE public.wallets SET balance_usdt=balance_usdt+trunc(p_crypto_amount,2) WHERE id=p_wallet_id;
 RETURN tid;
END $$;
REVOKE ALL ON FUNCTION public.create_sandbox_deposit(UUID,UUID,NUMERIC,NUMERIC) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.create_sandbox_deposit(UUID,UUID,NUMERIC,NUMERIC) TO authenticated;
COMMIT;
