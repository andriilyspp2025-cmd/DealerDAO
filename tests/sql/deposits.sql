SELECT set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
DO $$
DECLARE before_balance NUMERIC; before_settled NUMERIC; r JSONB; pending UUID; uid UUID := '11111111-1111-4111-8111-111111111111';
BEGIN
 SELECT balance_usdt,onchain_settled_usdt INTO before_balance,before_settled FROM public.wallets WHERE user_id=uid;
 r:=public.credit_verified_onchain_deposit(uid,'0x'||repeat('a',64),12.345678,'USDT');
 ASSERT (r->>'credited')::BOOLEAN, 'first deposit credited';
 r:=public.credit_verified_onchain_deposit(uid,'0x'||repeat('A',64),12.345678,'USDT');
 ASSERT NOT (r->>'credited')::BOOLEAN, 'case-insensitive replay not credited';
 INSERT INTO public.transactions(user_id,wallet_id,type,provider,payment_method,fiat_amount,crypto_amount,status)
 SELECT uid,id,'deposit','onramper','card',12,12,'pending' FROM public.wallets WHERE user_id=uid RETURNING id INTO pending;
 PERFORM public.settle_verified_deposit(uid,'0x'||repeat('a',64),12.345678,'USDT',pending);
 ASSERT (SELECT status='completed' AND settled_by_transaction_id IS NOT NULL FROM public.transactions WHERE id=pending), 'manual/gateway race reconciles pending row';
 ASSERT (SELECT balance_usdt=before_balance+12.34 AND onchain_settled_usdt=before_settled+12.34 FROM public.wallets WHERE user_id=uid), 'atomic settled and book credit';
 ASSERT NOT has_function_privilege('authenticated','public.process_deposit_transaction(uuid,text,numeric)','EXECUTE'), 'client cannot self settle';
 ASSERT NOT has_function_privilege('anon','public.credit_verified_onchain_deposit(uuid,text,numeric,text)','EXECUTE'), 'anon cannot mint';
END $$;
