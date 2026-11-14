SELECT set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
UPDATE public.wallets SET balance_usdt=10000 WHERE user_id=auth.uid();
UPDATE public.house_treasury SET balance_usdt=100000,dealer_clearing_liability_usdt=0;
DO $$
DECLARE slug TEXT;choice TEXT;result JSONB;before_balance NUMERIC;before_bank NUMERIC;before_house NUMERIC;commitment JSONB;mult NUMERIC;i INT;
BEGIN
 FOREACH slug IN ARRAY ARRAY['blackjack-vip','roulette-european','baccarat-squeeze','holdem-nolimit'] LOOP
  PERFORM public.fund_live_room(slug,10000);
  choice:=CASE WHEN slug LIKE 'blackjack%' THEN 'main' WHEN slug LIKE 'roulette%' THEN 'red' ELSE 'player' END;
  SELECT balance_usdt INTO before_balance FROM public.wallets WHERE user_id=auth.uid();
  SELECT dealer_bankroll_usdt INTO before_bank FROM public.rooms WHERE id=slug;
  SELECT balance_usdt INTO before_house FROM public.house_treasury WHERE id=1;
  commitment:=public.live_room_commitment(slug);
  result:=public.play_live_room_round(slug,choice,10,'sql-test',commitment->>'server_seed_hash');
  ASSERT (result->>'balance_usdt')::NUMERIC+(result->>'dealer_bankroll_usdt')::NUMERIC=before_balance+before_bank,'P2P conservation';
  ASSERT (SELECT balance_usdt FROM public.house_treasury WHERE id=1)=before_house,'no double house debit';
  ASSERT (SELECT unsettled_delta_usdt=balance_usdt-onchain_settled_usdt FROM public.wallets WHERE user_id=auth.uid()),'book delta invariant';
  ASSERT result->'cv_telemetry'->>'source'='simulated','honest telemetry';
  ASSERT result->>'server_seed_hash'=encode(sha256(convert_to(result->>'server_seed','UTF8')),'hex'),'commit reveal';
  BEGIN
   PERFORM public.play_live_room_round(slug,choice,10,'sql-test',commitment->>'server_seed_hash');
   RAISE EXCEPTION 'stale seed accepted' USING ERRCODE='XX000';
  EXCEPTION WHEN raise_exception THEN NULL;END;
  BEGIN
   PERFORM public.play_live_room_round(slug,choice,0);
   RAISE EXCEPTION 'below min accepted' USING ERRCODE='XX000';
  EXCEPTION WHEN raise_exception THEN NULL;END;
  BEGIN
   PERFORM public.play_live_room_round(slug,choice,100000);
   RAISE EXCEPTION 'above max accepted' USING ERRCODE='XX000';
  EXCEPTION WHEN raise_exception THEN NULL;END;
 END LOOP;
 BEGIN
  PERFORM public.play_live_room_round('roulette-speed','green_zero',100);
  RAISE EXCEPTION 'insolvent dealer accepted' USING ERRCODE='XX000';
 EXCEPTION WHEN raise_exception THEN NULL;END;
 ASSERT public.blackjack_total(ARRAY[12,25,8])=12,'soft aces';
 ASSERT public.poker_seven(ARRAY[8,9,10,11,12,13,14])>public.poker_seven(ARRAY[0,13,26,39,1,2,3]),'straight flush beats quads';
 -- Baccarat ties refund main bets; zero is never red/even.
 FOR i IN 0..500 LOOP
  result:=public.live_game_result('baccarat','tie','vector-'||i,'test',0);
  IF result->'cv_telemetry'->>'player_total'=result->'cv_telemetry'->>'banker_total' THEN
   ASSERT (result->>'payout_multiplier')::NUMERIC=9,'baccarat tie payout';EXIT;
  END IF;
 END LOOP;
END $$;
DO $$
DECLARE uid UUID:=auth.uid();e JSONB;r JSONB;before_balance NUMERIC;result JSONB;v_seed TEXT;tid UUID;i INT;
BEGIN
 -- Demo enrollment is never a wallet debit.
 SELECT balance_usdt INTO before_balance FROM public.wallets WHERE user_id=uid;
 e:=public.join_tournament('nlh-main-event');
 ASSERT (SELECT balance_usdt FROM public.wallets WHERE user_id=uid)=before_balance,'demo never debits';
 -- Activate funded event from existing house reserves and purge fictional entrants.
 PERFORM public.fund_tournament('nlh-main-event',1000,10);
 e:=public.join_tournament('nlh-main-event');
 ASSERT (SELECT balance_usdt FROM public.wallets WHERE user_id=uid)=before_balance-10,'buy in deducted';
 PERFORM public.join_tournament('nlh-main-event');
 ASSERT (SELECT balance_usdt FROM public.wallets WHERE user_id=uid)=before_balance-10,'join idempotent';
 BEGIN
  PERFORM public.play_tournament_hand('nlh-main-event','finish');
  RAISE EXCEPTION 'solo sponsor claim accepted' USING ERRCODE='XX000';
 EXCEPTION WHEN raise_exception THEN NULL;END;
 UPDATE public.wallets SET balance_usdt=100 WHERE user_id='22222222-2222-4222-8222-222222222222';
 PERFORM set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',true);
 PERFORM public.join_tournament('nlh-main-event');
 PERFORM set_config('request.jwt.claim.sub',uid::TEXT,true);
 FOR i IN 0..100 LOOP
  v_seed:='win-vector-'||i;
  IF get_byte(sha256(convert_to(v_seed||':standard:0:0','UTF8')),0)<255 AND get_byte(sha256(convert_to(v_seed||':standard:0:0','UTF8')),0)%2<>0 THEN EXIT;END IF;
 END LOOP;
 UPDATE public.tournament_seeds SET seed=v_seed,nonce=0 WHERE entry_id=(e->>'id')::UUID;
 result:=public.play_tournament_hand('nlh-main-event','standard');
 ASSERT (result->>'prize')::NUMERIC=459,'45 percent funded pool';
 PERFORM public.play_tournament_hand('nlh-main-event','finish');
 ASSERT (SELECT balance_usdt FROM public.wallets WHERE user_id=uid)=before_balance-10+459,'prize paid once';
 -- Separate demo event verifies elimination without touching money.
 SELECT id INTO tid FROM public.tournaments WHERE slug='live-rooms-race';
 UPDATE public.tournaments SET format='elimination' WHERE id=tid;
 e:=public.join_tournament('live-rooms-race');
 FOR i IN 0..100 LOOP
  v_seed:='loss-vector-'||i;
  IF get_byte(sha256(convert_to(v_seed||':standard:0:0','UTF8')),0)<255 AND get_byte(sha256(convert_to(v_seed||':standard:0:0','UTF8')),0)%2=0 THEN EXIT;END IF;
 END LOOP;
 UPDATE public.tournament_seeds SET seed=v_seed,nonce=0 WHERE entry_id=(e->>'id')::UUID;
 -- Qualify the PL/pgSQL seed variable via a block label below if needed.
 result:=public.play_tournament_hand('live-rooms-race');
 ASSERT (result->'entry'->>'chip_stack')::BIGINT=0,'eliminated stack zero';
 ASSERT result->'entry'->>'status'='eliminated','elimination status';
END $$;
DO $$
DECLARE e JSONB;r JSONB;v_seed TEXT:='race-win-seed';outcome JSONB;choice TEXT;before_balance NUMERIC;commitment JSONB;
BEGIN
 INSERT INTO public.tournaments(slug,title,format,game_type) VALUES('race-funded-test','Funded race test','leaderboard_race','all');
 PERFORM public.fund_tournament('race-funded-test',1000,0);
 e:=public.join_tournament('race-funded-test');
 PERFORM public.live_room_commitment('roulette-european');
 UPDATE public.live_room_seeds SET seed=v_seed,nonce=0 WHERE user_id=auth.uid() AND room_id='roulette-european';
 outcome:=public.live_game_result('roulette','red',v_seed,'race',0);
 choice:=CASE outcome->'cv_telemetry'->>'pocket_color' WHEN 'red' THEN 'red' WHEN 'black' THEN 'black' ELSE 'green_zero' END;
 r:=public.play_live_room_round('roulette-european',choice,10,'race');
 ASSERT (SELECT points>0 AND position=1 FROM public.tournament_entries WHERE id=(e->>'id')::UUID),'room wins award race points and rank';
 BEGIN
  PERFORM public.play_tournament_hand('race-funded-test','finish');
  RAISE EXCEPTION 'early race claim accepted' USING ERRCODE='XX000';
 EXCEPTION WHEN raise_exception THEN NULL;END;
 UPDATE public.tournaments SET ends_at=now()-interval '1 second' WHERE slug='race-funded-test';
 SELECT balance_usdt INTO before_balance FROM public.wallets WHERE user_id=auth.uid();
 commitment:=public.tournament_commitment('race-funded-test');
 r:=public.play_tournament_hand('race-funded-test','finish',commitment->>'server_seed_hash');
 ASSERT (r->>'prize')::NUMERIC=450,'race first-position payout';
 ASSERT (SELECT balance_usdt=before_balance+450 FROM public.wallets WHERE user_id=auth.uid()),'race prize credited';
END $$;
DO $$ DECLARE r JSONB;BEGIN
 PERFORM public.live_room_commitment('blackjack-vip');
 UPDATE public.live_room_seeds SET seed='server-vector',nonce=2 WHERE user_id=auth.uid() AND room_id='blackjack-vip';
 r:=public.play_live_room_round('blackjack-vip','main',5,'client');
 ASSERT (r->>'payout_multiplier')::NUMERIC=1,'known push vector';
 ASSERT EXISTS(SELECT 1 FROM public.transactions WHERE game_round_id=(r->>'round_id')::UUID AND crypto_amount=0),'push audit row';
END $$;
SET ROLE authenticated;
DO $$ BEGIN
 ASSERT NOT has_function_privilege('authenticated','public.fund_live_room(text,numeric,uuid)','EXECUTE'),'players cannot fund rooms';
 BEGIN
  PERFORM seed FROM public.live_room_seeds;
  RAISE EXCEPTION 'private live seeds exposed' USING ERRCODE='XX000';
 EXCEPTION WHEN insufficient_privilege THEN NULL;END;
END $$;
RESET ROLE;
