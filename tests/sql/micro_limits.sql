SELECT set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
DO $$ DECLARE added NUMERIC; house_before NUMERIC; clearing_before NUMERIC; rooms_before NUMERIC; BEGIN
 ASSERT NOT EXISTS(SELECT 1 FROM public.rooms r JOIN public._micro_room_snapshot s USING(id) WHERE r.dealer_bankroll_usdt<>s.dealer_bankroll_usdt),'production migration preserves actual room reserves';
 ASSERT (SELECT balance_usdt FROM public.house_treasury WHERE id=1)=(SELECT balance_usdt FROM public._micro_house_snapshot),'production migration preserves treasury';
 ASSERT (SELECT count(*)=6 AND bool_and(min_bet_usdt=0.01 AND min_bet=0.01) FROM public.rooms WHERE id IN ('blackjack-vip','blackjack-classic','roulette-european','roulette-speed','baccarat-squeeze','holdem-nolimit')),'all six canonical rooms allow cent wagers';
 BEGIN
  PERFORM public.seed_sandbox_room_bankrolls();
  RAISE EXCEPTION 'sandbox seed enabled without opt-in' USING ERRCODE='XX000';
 EXCEPTION WHEN raise_exception THEN NULL; END;
 ASSERT NOT has_function_privilege('authenticated','public.seed_sandbox_room_bankrolls()','EXECUTE'),'players cannot seed room reserves';
 ASSERT NOT has_function_privilege('anon','public.seed_sandbox_room_bankrolls()','EXECUTE'),'anonymous cannot seed reserves';
 SELECT balance_usdt,dealer_clearing_liability_usdt INTO house_before,clearing_before FROM public.house_treasury WHERE id=1;
 SELECT sum(dealer_bankroll_usdt) INTO rooms_before FROM public.rooms;
 UPDATE public.deposit_configuration SET sandbox_enabled=true WHERE id=1;
 added:=public.seed_sandbox_room_bankrolls();
 ASSERT (SELECT bool_and(dealer_bankroll_usdt>=50000) FROM public.rooms),'sandbox tables immediately playable';
 ASSERT (SELECT balance_usdt=house_before AND dealer_clearing_liability_usdt=clearing_before+added FROM public.house_treasury WHERE id=1),'sandbox funding preserves house availability and updates clearing';
 ASSERT (SELECT sum(dealer_bankroll_usdt)=rooms_before+added FROM public.rooms),'only explicit virtual capital is added to sandbox reserves';
 ASSERT public.seed_sandbox_room_bankrolls()=0,'sandbox seeding is idempotent at target';
END $$;
DO $$ DECLARE uid UUID:=auth.uid();r JSONB;h TEXT;seed TEXT;outcome TEXT;pick TEXT;idx INT;total NUMERIC;before_house NUMERIC;bad NUMERIC; BEGIN
 UPDATE public.wallets SET balance_usdt=0.38,loss_pool_usdt=0 WHERE user_id=uid;
 SELECT balance_usdt INTO before_house FROM public.house_treasury WHERE id=1;
 total:=before_house+0.38;
 FOR idx IN 0..2 LOOP
  h:=public.get_coin_flip_commitment(uid);
  SELECT server_seed INTO seed FROM public.coin_flip_seeds WHERE user_id=uid;
  outcome:=CASE WHEN get_byte(sha256(convert_to(seed||':outcome','UTF8')),0)%2=0 THEN 'heads' ELSE 'tails' END;
  pick:=CASE WHEN idx=0 THEN CASE WHEN outcome='heads' THEN 'tails' ELSE 'heads' END ELSE outcome END;
  r:=public.play_coin_flip(uid,0.01,pick,h);
  ASSERT (r->>'won')::BOOLEAN=(idx>0),'deterministic cent loss/win vectors';
  ASSERT EXISTS(SELECT 1 FROM public.game_rounds WHERE id=(r->>'round_id')::UUID AND bet_amount=0.01),'round constraint accepts cents';
  ASSERT (SELECT balance_usdt+loss_pool_usdt+(SELECT balance_usdt FROM public.house_treasury WHERE id=1)=total FROM public.wallets WHERE user_id=uid),'cent waterfall conserves ledger funds';
  IF idx=0 THEN ASSERT (r->>'new_loss_pool')::NUMERIC=0.01 AND (r->>'new_balance')::NUMERIC=0.37,'one cent isolated loss';
  ELSIF idx=1 THEN ASSERT (r->>'paid_from_loss_pool')::NUMERIC=0.01 AND (r->>'paid_from_house')::NUMERIC=0,'own cent loss pool recovered first';
  ELSE ASSERT (r->>'paid_from_house')::NUMERIC=0.01 AND (r->>'new_balance')::NUMERIC=0.39,'next cent win draws treasury';END IF;
 END LOOP;
 h:=public.get_coin_flip_commitment(uid);
 FOREACH bad IN ARRAY ARRAY[0,0.001,0.009,0.011,-0.01,'NaN'::NUMERIC,'Infinity'::NUMERIC,NULL::NUMERIC] LOOP
  BEGIN
   PERFORM public.play_coin_flip(uid,bad,'heads',h);
   RAISE EXCEPTION 'invalid micro wager accepted' USING ERRCODE='XX000';
  EXCEPTION WHEN raise_exception THEN NULL; END;
 END LOOP;
 ASSERT public.get_coin_flip_commitment(uid)=h,'invalid micro bets do not consume seed';
END $$;
DO $$ DECLARE r JSONB;slug TEXT;choice TEXT;before_balance NUMERIC;before_bank NUMERIC;commitment JSONB;bad NUMERIC; BEGIN
 UPDATE public.wallets SET balance_usdt=0.38 WHERE user_id=auth.uid();
 FOREACH slug IN ARRAY ARRAY['blackjack-vip','blackjack-classic','roulette-european','roulette-speed','baccarat-squeeze','holdem-nolimit'] LOOP
  SELECT balance_usdt INTO before_balance FROM public.wallets WHERE user_id=auth.uid();
  SELECT dealer_bankroll_usdt INTO before_bank FROM public.rooms WHERE id=slug;
  choice:=CASE WHEN slug LIKE 'blackjack%' THEN 'main' WHEN slug LIKE 'roulette%' THEN 'red' ELSE 'player' END;
  commitment:=public.live_room_commitment(slug);
  r:=public.play_live_room_round(slug,choice,0.01,'micro-test',commitment->>'server_seed_hash');
  ASSERT (r->>'payout_usdt')::NUMERIC=trunc(0.01*(r->>'payout_multiplier')::NUMERIC,2),'cent gross payout truncates consistently';
  ASSERT (r->>'balance_usdt')::NUMERIC+(r->>'dealer_bankroll_usdt')::NUMERIC=before_balance+before_bank,'cent live rounds conserve player/room funds';
 END LOOP;
 FOREACH bad IN ARRAY ARRAY[0,0.001,0.009,0.011,-0.01,'NaN'::NUMERIC,NULL::NUMERIC] LOOP
  BEGIN
   PERFORM public.play_live_room_round('blackjack-vip','main',bad);
   RAISE EXCEPTION 'invalid live micro wager accepted' USING ERRCODE='XX000';
  EXCEPTION WHEN raise_exception THEN NULL; END;
 END LOOP;
END $$;
DO $$ DECLARE uid UUID:=auth.uid();r JSONB;rid UUID:=gen_random_uuid();lease UUID:=gen_random_uuid();hash TEXT:='0x'||encode(gen_random_bytes(32),'hex');bad NUMERIC; BEGIN
 UPDATE public.wallets SET balance_usdt=0.38 WHERE user_id=uid;
 r:=public.prepare_withdrawal_transaction(uid,'0x'||repeat('4',40),0.05,rid);
 ASSERT (SELECT balance_usdt=0.33 FROM public.wallets WHERE user_id=uid),'five cent withdrawal reserved';
 PERFORM public.prepare_withdrawal_transaction(uid,'0x'||repeat('4',40),0.05,rid);
 ASSERT (SELECT balance_usdt=0.33 FROM public.wallets WHERE user_id=uid),'micro withdrawal replay reserves once';
 PERFORM public.claim_withdrawal((r->>'transaction_id')::UUID,'0x'||repeat('5',40),true,lease);
 PERFORM public.save_signed_withdrawal((r->>'transaction_id')::UUID,lease,'0x01',hash);
 PERFORM public.finalize_withdrawal_transaction((r->>'transaction_id')::UUID,hash);
 ASSERT (SELECT status='completed' AND crypto_amount=0.05 FROM public.transactions WHERE id=(r->>'transaction_id')::UUID),'micro withdrawal completes without double debit';
 FOREACH bad IN ARRAY ARRAY[0,0.01,0.04,0.049,0.051,-0.05,'NaN'::NUMERIC,NULL::NUMERIC] LOOP
  BEGIN
   PERFORM public.prepare_withdrawal_transaction(uid,'0x'||repeat('4',40),bad);
   RAISE EXCEPTION 'invalid micro withdrawal accepted' USING ERRCODE='XX000';
  EXCEPTION WHEN raise_exception THEN NULL; END;
 END LOOP;
 r:=public.prepare_withdrawal_transaction(uid,'0x'||repeat('4',40),0.05);
 PERFORM public.fail_withdrawal_transaction((r->>'transaction_id')::UUID,'micro test refund');
 PERFORM public.fail_withdrawal_transaction((r->>'transaction_id')::UUID,'micro test duplicate refund');
 ASSERT (SELECT balance_usdt=0.33 AND unsettled_delta_usdt=balance_usdt-onchain_settled_usdt FROM public.wallets WHERE user_id=uid),'micro refund/delta remain exact';
 ASSERT NOT has_function_privilege('authenticated','public.prepare_withdrawal_transaction(uuid,text,numeric,uuid)','EXECUTE'),'micro withdrawals remain service-only';
END $$;
-- Restore sandbox target, then save exact state for a migration rerun.
SELECT public.seed_sandbox_room_bankrolls();
TRUNCATE public._micro_room_snapshot,public._micro_house_snapshot;
INSERT INTO public._micro_room_snapshot SELECT id,dealer_bankroll_usdt FROM public.rooms;
INSERT INTO public._micro_house_snapshot SELECT balance_usdt,dealer_clearing_liability_usdt FROM public.house_treasury WHERE id=1;
