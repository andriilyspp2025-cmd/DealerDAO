SELECT set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
-- Run against the complete 0001..0010 chain, including real legacy backfill.
DO $$ DECLARE label TEXT; t public.transactions%ROWTYPE; w public.wallets%ROWTYPE; BEGIN
 ASSERT NOT EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='public' AND p.prosecdef AND NOT coalesce(p.proconfig @> ARRAY['search_path=pg_catalog, public, extensions'],false)), 'all definer functions have a pinned safe path';
 ASSERT NOT has_function_privilege('anon','public.resolve_nickname(text)','EXECUTE'),'nickname lookup cannot expose emails before login';
 ASSERT NOT has_function_privilege('authenticated','public.resolve_nickname(text)','EXECUTE'),'players cannot enumerate emails';
 ASSERT NOT has_schema_privilege('authenticated','public','CREATE'), 'players cannot shadow public functions';
 ASSERT NOT EXISTS(SELECT 1 FROM public.wallets WHERE unsettled_delta_usdt<>balance_usdt-onchain_settled_usdt), 'all game/deposit/withdrawal deltas agree';
 SELECT * INTO STRICT w FROM public.wallets WHERE user_id=auth.uid();
 FOREACH label IN ARRAY ARRAY['deposit','withdrawal','bet','win','payout','tournament_buyin','tournament_prize'] LOOP
  INSERT INTO public.transactions(user_id,wallet_id,type,provider,payment_method,fiat_amount,crypto_amount,status)
  VALUES(w.user_id,w.id,label::public.transaction_type,'direct_crypto','crypto',1,1,'pending') RETURNING * INTO t;
  UPDATE public.transactions SET status='processing' WHERE id=t.id;
  UPDATE public.transactions SET status='completed' WHERE id=t.id;
  UPDATE public.transactions SET status='failed' WHERE id=t.id;
  DELETE FROM public.transactions WHERE id=t.id;
 END LOOP;
 ASSERT EXISTS(SELECT 1 FROM public.transactions WHERE type='bet' AND game_round_id IS NOT NULL),'loss ledger uses bet';
 ASSERT EXISTS(SELECT 1 FROM public.transactions WHERE type='win' AND game_round_id IS NOT NULL),'win ledger uses win';
 ASSERT EXISTS(SELECT 1 FROM public.transactions WHERE type='tournament_buyin' AND tournament_entry_id IS NOT NULL),'buy-in linked to entry';
 ASSERT EXISTS(SELECT 1 FROM public.transactions WHERE type='tournament_prize' AND tournament_entry_id IS NOT NULL),'prize linked to entry';
 BEGIN
  PERFORM public.prepare_withdrawal_transaction(w.user_id,w.wallet_address,1);
  RAISE EXCEPTION 'withdrawal to custodial address accepted' USING ERRCODE='XX000';
 EXCEPTION WHEN raise_exception THEN NULL; END;
 -- Signing/finalization cannot resurrect terminal jobs after a refund.
 BEGIN
  PERFORM public.claim_withdrawal((SELECT id FROM public.transactions WHERE type='withdrawal' AND status='failed' AND destination_address IS NOT NULL LIMIT 1),'0x'||repeat('1',40),true,gen_random_uuid());
  RAISE EXCEPTION 'terminal withdrawal re-leased' USING ERRCODE='XX000';
 EXCEPTION WHEN raise_exception OR no_data_found THEN NULL; END;
END $$;
GRANT INSERT ON public.transactions TO authenticated;
SET ROLE authenticated;
DO $$ BEGIN
 ASSERT NOT has_column_privilege('authenticated','public.profiles','tier','UPDATE'),'player cannot elevate profile tier';
 ASSERT NOT has_column_privilege('authenticated','public.profiles','balance_usdt','UPDATE'),'player cannot forge profile funds';
 BEGIN
  INSERT INTO public.transactions(user_id,wallet_id,type,provider,payment_method,fiat_amount,crypto_amount,status,tournament_entry_id)
  SELECT auth.uid(),id,'deposit','onramper','card',10,10,'pending','00000000-0000-4000-8000-000000000000' FROM public.wallets WHERE user_id=auth.uid();
  RAISE EXCEPTION 'forged tournament checkout accepted' USING ERRCODE='XX000';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
