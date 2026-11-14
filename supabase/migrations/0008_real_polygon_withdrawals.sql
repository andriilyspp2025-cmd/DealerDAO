-- Run after 0007. Enum is only consumed by RPCs after this migration commits.
ALTER TYPE public.transaction_status ADD VALUE IF NOT EXISTS 'processing';
BEGIN;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS destination_address TEXT CHECK(destination_address ~ '^0x[0-9a-fA-F]{40}$'),
 ADD COLUMN IF NOT EXISTS withdrawal_request_id UUID UNIQUE,
 ADD COLUMN IF NOT EXISTS failure_reason TEXT;
-- Trust only service-maintained verification records, not editable profile tier fields.
ALTER TABLE public.kyc_status ENABLE ROW LEVEL SECURITY;
REVOKE INSERT,UPDATE,DELETE ON public.kyc_status FROM PUBLIC,anon,authenticated;
CREATE TABLE IF NOT EXISTS public.withdrawal_jobs(
 transaction_id UUID PRIMARY KEY REFERENCES public.transactions(id),
 signer_address TEXT, signed_transaction TEXT, tx_hash TEXT,
 lease_until TIMESTAMPTZ, lease_token UUID, source_active BOOLEAN,
 CHECK(signed_transaction IS NULL OR tx_hash IS NOT NULL)
);
ALTER TABLE public.withdrawal_jobs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.withdrawal_jobs FROM PUBLIC,anon,authenticated;
ALTER TABLE public.withdrawal_jobs ADD COLUMN IF NOT EXISTS last_checked_at TIMESTAMPTZ;
GRANT SELECT,UPDATE(last_checked_at) ON public.withdrawal_jobs TO service_role;
CREATE UNIQUE INDEX IF NOT EXISTS withdrawal_signer_busy ON public.withdrawal_jobs(lower(signer_address)) WHERE signer_address IS NOT NULL;
CREATE OR REPLACE FUNCTION public.withdrawal_limits(p_user_id UUID) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE lim NUMERIC:=100; used NUMERIC; has_mfa BOOLEAN:=false;
BEGIN
 IF EXISTS(SELECT 1 FROM public.kyc_status WHERE user_id=p_user_id AND provider='sumsub' AND status='approved' AND level>=2) THEN lim:=50000;
 ELSE
   IF to_regclass('auth.mfa_factors') IS NOT NULL THEN
     EXECUTE 'SELECT EXISTS(SELECT 1 FROM auth.mfa_factors WHERE user_id=$1 AND status::text=''verified'')' INTO has_mfa USING p_user_id;
   END IF;
   IF has_mfa THEN lim:=2000; END IF;
 END IF;
 SELECT coalesce(sum(crypto_amount),0) INTO used FROM public.transactions
 WHERE user_id=p_user_id AND type='withdrawal' AND destination_address IS NOT NULL AND game_round_id IS NULL
 AND status::TEXT IN ('pending','processing','completed') AND created_at>=now()-interval '24 hours';
 RETURN jsonb_build_object('daily_limit',lim,'used_today',used);
END $$;
REVOKE ALL ON FUNCTION public.withdrawal_limits(UUID) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.withdrawal_limits(UUID) TO service_role;
CREATE OR REPLACE FUNCTION public.prepare_withdrawal_transaction(p_user_id UUID,p_destination_address TEXT,p_amount NUMERIC,p_request_id UUID DEFAULT gen_random_uuid()) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE w public.wallets%ROWTYPE; t public.transactions%ROWTYPE; limits JSONB;
BEGIN
 IF p_amount IS NULL OR p_amount::TEXT IN ('NaN','Infinity','-Infinity') OR p_amount<1 OR p_amount<>trunc(p_amount,2) OR p_destination_address IS NULL OR p_destination_address !~ '^0x[0-9a-fA-F]{40}$' OR lower(p_destination_address)='0x0000000000000000000000000000000000000000' OR p_request_id IS NULL THEN RAISE EXCEPTION 'Invalid withdrawal amount or destination'; END IF;
 SELECT * INTO STRICT w FROM public.wallets WHERE user_id=p_user_id FOR UPDATE;
 SELECT * INTO t FROM public.transactions WHERE withdrawal_request_id=p_request_id;
 IF FOUND THEN
   IF t.user_id<>p_user_id OR lower(t.destination_address)<>lower(p_destination_address) OR t.crypto_amount<>p_amount THEN RAISE EXCEPTION 'Request ID already used'; END IF;
 ELSE
   IF NOT w.is_hd_derived THEN RAISE EXCEPTION 'Deposit wallet setup is incomplete'; END IF;
   IF w.balance_usdt<p_amount THEN RAISE EXCEPTION 'Insufficient playable balance'; END IF;
   limits:=public.withdrawal_limits(p_user_id);
   IF (limits->>'used_today')::NUMERIC+p_amount>(limits->>'daily_limit')::NUMERIC THEN RAISE EXCEPTION 'Daily KYC withdrawal limit exceeded'; END IF;
   INSERT INTO public.transactions(user_id,wallet_id,type,provider,payment_method,fiat_amount,crypto_amount,crypto_currency,status,destination_address,withdrawal_request_id)
   VALUES(p_user_id,w.id,'withdrawal','direct_crypto','crypto',p_amount,p_amount,'USDT','processing',p_destination_address,p_request_id) RETURNING * INTO t;
   UPDATE public.wallets SET balance_usdt=balance_usdt-p_amount WHERE id=w.id;
   INSERT INTO public.withdrawal_jobs(transaction_id) VALUES(t.id);
 END IF;
 RETURN jsonb_build_object('transaction_id',t.id,'status',t.status,'tx_hash',t.tx_hash,'destination_address',t.destination_address,'amount',t.crypto_amount,'wallet_address',w.wallet_address,'loss_wallet_address',w.loss_wallet_address,'derivation_index',w.derivation_index,'onchain_settled_usdt',w.onchain_settled_usdt);
END $$;
REVOKE ALL ON FUNCTION public.prepare_withdrawal_transaction(UUID,TEXT,NUMERIC,UUID) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.prepare_withdrawal_transaction(UUID,TEXT,NUMERIC,UUID) TO service_role;
CREATE OR REPLACE FUNCTION public.claim_withdrawal(p_transaction_id UUID,p_signer_address TEXT,p_source_active BOOLEAN,p_lease UUID) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE j public.withdrawal_jobs%ROWTYPE;
BEGIN
 SELECT * INTO STRICT j FROM public.withdrawal_jobs WHERE transaction_id=p_transaction_id FOR UPDATE;
 IF j.signed_transaction IS NOT NULL THEN RETURN to_jsonb(j); END IF;
 IF j.lease_until>now() THEN RAISE EXCEPTION 'Withdrawal is already processing; retry later'; END IF;
 UPDATE public.withdrawal_jobs SET signer_address=p_signer_address,source_active=p_source_active,lease_until=now()+interval '2 minutes',lease_token=p_lease WHERE transaction_id=p_transaction_id RETURNING * INTO j;
 RETURN to_jsonb(j);
END $$;
CREATE OR REPLACE FUNCTION public.save_signed_withdrawal(p_transaction_id UUID,p_lease UUID,p_raw TEXT,p_hash TEXT) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
BEGIN
 UPDATE public.withdrawal_jobs SET signed_transaction=p_raw,tx_hash=p_hash WHERE transaction_id=p_transaction_id AND lease_token=p_lease AND lease_until>now() AND signed_transaction IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'Signing lease expired; retry withdrawal'; END IF;
 UPDATE public.transactions SET tx_hash=p_hash WHERE id=p_transaction_id;
END $$;
CREATE OR REPLACE FUNCTION public.finalize_withdrawal_transaction(p_transaction_id UUID,p_tx_hash TEXT) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE t public.transactions%ROWTYPE; j public.withdrawal_jobs%ROWTYPE;
BEGIN
 SELECT * INTO STRICT t FROM public.transactions WHERE id=p_transaction_id FOR UPDATE;
 IF t.status='completed' THEN RETURN; END IF;
 SELECT * INTO STRICT j FROM public.withdrawal_jobs WHERE transaction_id=t.id FOR UPDATE;
 IF t.status::TEXT<>'processing' OR j.tx_hash IS DISTINCT FROM p_tx_hash OR j.signed_transaction IS NULL THEN RAISE EXCEPTION 'Invalid withdrawal completion'; END IF;
 IF j.source_active THEN UPDATE public.wallets SET onchain_settled_usdt=greatest(0,onchain_settled_usdt-t.crypto_amount) WHERE id=t.wallet_id; END IF;
 UPDATE public.transactions SET status='completed',tx_hash=p_tx_hash WHERE id=t.id;
 UPDATE public.withdrawal_jobs SET signer_address=NULL,lease_until=NULL WHERE transaction_id=t.id;
END $$;
CREATE OR REPLACE FUNCTION public.fail_withdrawal_transaction(p_transaction_id UUID,p_reason TEXT,p_lease UUID DEFAULT NULL,p_confirmed_revert BOOLEAN DEFAULT false) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE t public.transactions%ROWTYPE; j public.withdrawal_jobs%ROWTYPE;
BEGIN
 SELECT * INTO STRICT t FROM public.transactions WHERE id=p_transaction_id FOR UPDATE;
 IF t.status='failed' THEN RETURN; END IF;
 SELECT * INTO STRICT j FROM public.withdrawal_jobs WHERE transaction_id=t.id FOR UPDATE;
 IF t.status::TEXT<>'processing' OR (j.signed_transaction IS NOT NULL AND NOT p_confirmed_revert) OR
 (j.signed_transaction IS NULL AND j.lease_until>now() AND j.lease_token IS DISTINCT FROM p_lease) THEN RAISE EXCEPTION 'Withdrawal cannot safely be refunded'; END IF;
 UPDATE public.wallets SET balance_usdt=balance_usdt+t.crypto_amount WHERE id=t.wallet_id;
 UPDATE public.transactions SET status='failed',failure_reason=left(p_reason,250) WHERE id=t.id;
 UPDATE public.withdrawal_jobs SET signer_address=NULL,lease_until=NULL WHERE transaction_id=t.id;
END $$;
REVOKE ALL ON FUNCTION public.claim_withdrawal(UUID,TEXT,BOOLEAN,UUID),public.save_signed_withdrawal(UUID,UUID,TEXT,TEXT),public.finalize_withdrawal_transaction(UUID,TEXT),public.fail_withdrawal_transaction(UUID,TEXT,UUID,BOOLEAN) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_withdrawal(UUID,TEXT,BOOLEAN,UUID),public.save_signed_withdrawal(UUID,UUID,TEXT,TEXT),public.finalize_withdrawal_transaction(UUID,TEXT),public.fail_withdrawal_transaction(UUID,TEXT,UUID,BOOLEAN) TO service_role;
COMMIT;
