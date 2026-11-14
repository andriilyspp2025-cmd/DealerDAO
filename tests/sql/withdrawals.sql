DO $$
DECLARE uid UUID:='11111111-1111-4111-8111-111111111111'; r JSONB; rid UUID:=gen_random_uuid(); before_settled NUMERIC; signed_hash TEXT:='0x'||encode(gen_random_bytes(32),'hex');
BEGIN
 DELETE FROM auth.mfa_factors WHERE user_id=uid;
 DELETE FROM public.kyc_status WHERE user_id=uid;
 UPDATE public.transactions SET created_at=now()-interval '25 hours' WHERE user_id=uid AND destination_address IS NOT NULL;
 UPDATE public.wallets SET balance_usdt=500 WHERE user_id=uid;
 SELECT onchain_settled_usdt INTO before_settled FROM public.wallets WHERE user_id=uid;
 r:=public.prepare_withdrawal_transaction(uid,'0x'||repeat('4',40),60,rid);
 ASSERT (SELECT balance_usdt=440 AND onchain_settled_usdt=before_settled FROM public.wallets WHERE user_id=uid),'reserve book only';
 PERFORM public.prepare_withdrawal_transaction(uid,'0x'||repeat('4',40),60,rid);
 ASSERT (SELECT balance_usdt=440 FROM public.wallets WHERE user_id=uid),'request replay reserves once';
 BEGIN
  PERFORM public.prepare_withdrawal_transaction(uid,'0x'||repeat('4',40),41);
  RAISE EXCEPTION 'daily limit bypass' USING ERRCODE='XX000';
 EXCEPTION WHEN raise_exception THEN NULL; END;
 PERFORM public.fail_withdrawal_transaction((r->>'transaction_id')::UUID,'test failure');
 PERFORM public.fail_withdrawal_transaction((r->>'transaction_id')::UUID,'test retry');
 ASSERT (SELECT balance_usdt=500 FROM public.wallets WHERE user_id=uid),'refund once';
 ASSERT (public.withdrawal_limits(uid)->>'used_today')::NUMERIC=0,'failed requests release daily allowance';
 INSERT INTO auth.mfa_factors VALUES(uid,'verified');
 ASSERT (public.withdrawal_limits(uid)->>'daily_limit')::NUMERIC=2000,'verified MFA limit';
 INSERT INTO public.profiles(id,nickname) VALUES(uid,'withdraw_user') ON CONFLICT DO NOTHING;
 INSERT INTO public.kyc_status(user_id,level,provider,status) VALUES(uid,2,'sumsub','approved');
 ASSERT (public.withdrawal_limits(uid)->>'daily_limit')::NUMERIC=50000,'trusted Sumsub limit';
 r:=public.prepare_withdrawal_transaction(uid,'0x'||repeat('4',40),10);
 rid:=gen_random_uuid();
 PERFORM public.claim_withdrawal((r->>'transaction_id')::UUID,'0x'||repeat('5',40),true,rid);
 PERFORM public.save_signed_withdrawal((r->>'transaction_id')::UUID,rid,'0x01',signed_hash);
 BEGIN
  PERFORM public.fail_withdrawal_transaction((r->>'transaction_id')::UUID,'unsafe timeout refund');
  RAISE EXCEPTION 'signed withdrawal refunded without proof' USING ERRCODE='XX000';
 EXCEPTION WHEN raise_exception THEN NULL; END;
 PERFORM public.finalize_withdrawal_transaction((r->>'transaction_id')::UUID,signed_hash);
 PERFORM public.finalize_withdrawal_transaction((r->>'transaction_id')::UUID,signed_hash);
 ASSERT (SELECT balance_usdt=490 AND onchain_settled_usdt=greatest(0,before_settled-10) FROM public.wallets WHERE user_id=uid),'finalize once with settled debit';
 ASSERT NOT has_function_privilege('authenticated','public.prepare_withdrawal_transaction(uuid,text,numeric,uuid)','EXECUTE'),'no client reserve';
END $$;
