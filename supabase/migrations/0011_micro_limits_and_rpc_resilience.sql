-- Micro-stakes and guarded sandbox room funding. RPC failover is application-side.
-- No live assets move and no production room bankroll is seeded by default.
BEGIN;
ALTER TABLE public.rooms ALTER COLUMN min_bet_usdt SET DEFAULT 0.01;
UPDATE public.rooms SET min_bet_usdt=0.01,min_bet=0.01 WHERE id IN
 ('blackjack-vip','blackjack-classic','roulette-european','roulette-speed','baccarat-squeeze','holdem-nolimit');
-- RPC validation alone is insufficient: the round ledger also enforced >= 1.
ALTER TABLE public.game_rounds DROP CONSTRAINT IF EXISTS game_rounds_valid;
ALTER TABLE public.game_rounds ADD CONSTRAINT game_rounds_valid CHECK(
 bet_amount>=0.01 AND payout_total>=0 AND paid_from_loss_pool>=0 AND paid_from_house>=0 AND
 (game_type='coin_flip' AND choice IN ('heads','tails') AND outcome IN ('heads','tails') AND choice IS NOT NULL AND outcome IS NOT NULL AND won=(choice=outcome) AND payout_total=CASE WHEN won THEN bet_amount*2 ELSE 0 END AND paid_from_loss_pool+paid_from_house=CASE WHEN won THEN bet_amount ELSE 0 END
 OR game_type='dealer_table'
 OR game_type IN ('blackjack','roulette','baccarat','holdem') AND room_id IS NOT NULL AND wager_usdt IS NOT NULL AND payout_usdt IS NOT NULL AND payout_multiplier IS NOT NULL AND wager_usdt=bet_amount AND payout_usdt=payout_total AND payout_multiplier>=0 AND won=(payout_total>bet_amount)));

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
     p_bet_amount < 0.01 OR p_bet_amount > 9999999999999999.99 OR p_bet_amount <> round(p_bet_amount, 2) THEN
    RAISE EXCEPTION 'Bet must be at least 0.01 USDT with at most two decimal places';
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
    (CASE WHEN v_won THEN 'win' ELSE 'bet' END)::public.transaction_type,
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

CREATE OR REPLACE FUNCTION public.play_live_room_round(p_room_slug TEXT,p_bet_choice TEXT,p_wager_usdt NUMERIC,p_client_seed TEXT DEFAULT 'dealerdao-live',p_expected_seed_hash TEXT DEFAULT NULL) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,extensions AS $$
DECLARE w public.wallets%ROWTYPE;r public.rooms%ROWTYPE;s public.live_room_seeds%ROWTYPE; result JSONB; payout NUMERIC;max_mult NUMERIC;rid UUID:=gen_random_uuid();next_seed TEXT;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to play'; END IF;
 IF p_wager_usdt IS NULL OR p_wager_usdt<0.01 OR p_wager_usdt::TEXT IN ('NaN','Infinity','-Infinity') OR p_wager_usdt<>trunc(p_wager_usdt,2) OR p_client_seed IS NULL OR length(p_client_seed)>128 OR p_bet_choice IS NULL THEN RAISE EXCEPTION 'Invalid wager or seed'; END IF;
 SELECT * INTO STRICT w FROM public.wallets WHERE user_id=auth.uid() FOR UPDATE;
 SELECT * INTO STRICT r FROM public.rooms WHERE id=p_room_slug FOR UPDATE;
 -- Tournament locks precede treasury locks in every settlement path.
 PERFORM 1 FROM public.tournaments WHERE format='leaderboard_race' AND status IN ('open','running') ORDER BY id FOR UPDATE;
 PERFORM 1 FROM public.house_treasury WHERE id=1 FOR UPDATE;
 IF r.status<>'live' OR p_wager_usdt<r.min_bet_usdt OR p_wager_usdt>r.max_bet_usdt THEN RAISE EXCEPTION 'Wager outside room limits'; END IF;
 IF w.balance_usdt<p_wager_usdt THEN RAISE EXCEPTION 'Insufficient playable balance'; END IF;
 max_mult:=CASE r.game_type WHEN 'blackjack' THEN 2.5 WHEN 'roulette' THEN CASE WHEN p_bet_choice='green_zero' THEN 36 ELSE 2 END WHEN 'baccarat' THEN CASE p_bet_choice WHEN 'tie' THEN 9 WHEN 'banker' THEN 1.95 ELSE 2 END ELSE 2 END;
 IF r.dealer_bankroll_usdt<p_wager_usdt*(max_mult-1) THEN RAISE EXCEPTION 'Dealer bankroll cannot cover this bet'; END IF;
 PERFORM public.live_room_commitment(p_room_slug);
 SELECT * INTO STRICT s FROM public.live_room_seeds WHERE user_id=auth.uid() AND room_id=p_room_slug FOR UPDATE;
 IF p_expected_seed_hash IS NOT NULL AND p_expected_seed_hash<>encode(sha256(convert_to(s.seed,'UTF8')),'hex') THEN RAISE EXCEPTION 'Commitment changed; refresh before betting'; END IF;
 result:=public.live_game_result(r.game_type,p_bet_choice,s.seed,p_client_seed,s.nonce);
 payout:=trunc(p_wager_usdt*(result->>'payout_multiplier')::NUMERIC,2);
 UPDATE public.wallets SET balance_usdt=balance_usdt-p_wager_usdt+payout WHERE id=w.id RETURNING * INTO w;
 UPDATE public.rooms SET dealer_bankroll_usdt=dealer_bankroll_usdt+p_wager_usdt-payout WHERE id=r.id RETURNING * INTO r;
 UPDATE public.house_treasury SET dealer_clearing_liability_usdt=dealer_clearing_liability_usdt+p_wager_usdt-payout WHERE id=1;
 INSERT INTO public.game_rounds(id,user_id,wallet_id,game_type,bet_amount,won,payout_total,server_seed_hash,server_seed,room_id,bet_choice,wager_usdt,payout_multiplier,payout_usdt,outcome_summary,cv_telemetry,client_seed,nonce)
 VALUES(rid,auth.uid(),w.id,r.game_type,p_wager_usdt,payout>p_wager_usdt,payout,encode(sha256(convert_to(s.seed,'UTF8')),'hex'),s.seed,r.id,p_bet_choice,p_wager_usdt,(result->>'payout_multiplier')::NUMERIC,payout,result->>'outcome_summary',result->'cv_telemetry',p_client_seed,s.nonce);
 -- Net book movement; a zero-net push is an explicitly linked game audit row.
 INSERT INTO public.transactions(user_id,wallet_id,type,provider,payment_method,fiat_amount,crypto_amount,status,game_round_id)
 VALUES(auth.uid(),w.id,(CASE WHEN payout>=p_wager_usdt THEN 'win' ELSE 'bet' END)::public.transaction_type,'direct_crypto','crypto',abs(payout-p_wager_usdt),abs(payout-p_wager_usdt),'completed',rid);
 UPDATE public.tournament_entries e SET points=points+greatest(0,payout-p_wager_usdt),updated_at=now()
 FROM public.tournaments t WHERE e.tournament_id=t.id AND e.user_id=auth.uid() AND e.status='active' AND NOT t.is_demo AND t.format='leaderboard_race' AND t.status IN ('open','running') AND t.ends_at>now();
 UPDATE public.tournament_entries e SET position=q.rank FROM(SELECT e2.id,row_number() OVER(PARTITION BY e2.tournament_id ORDER BY e2.points DESC,e2.id)::INT rank FROM public.tournament_entries e2 JOIN public.tournaments t ON t.id=e2.tournament_id WHERE t.format='leaderboard_race' AND t.status IN ('open','running'))q WHERE e.id=q.id;
 next_seed:=encode(gen_random_bytes(32),'hex');
 UPDATE public.live_room_seeds SET seed=next_seed,nonce=nonce+1 WHERE user_id=auth.uid() AND room_id=p_room_slug;
 RETURN result||jsonb_build_object('round_id',rid,'balance_usdt',w.balance_usdt,'wager_usdt',p_wager_usdt,'payout_usdt',payout,'dealer_bankroll_usdt',r.dealer_bankroll_usdt,'server_seed',s.seed,'server_seed_hash',encode(sha256(convert_to(s.seed,'UTF8')),'hex'),'client_seed',p_client_seed,'nonce',s.nonce,'next_server_seed_hash',encode(sha256(convert_to(next_seed,'UTF8')),'hex'),'next_nonce',s.nonce+1);
END $$;

CREATE OR REPLACE FUNCTION public.prepare_withdrawal_transaction(p_user_id UUID,p_destination_address TEXT,p_amount NUMERIC,p_request_id UUID DEFAULT gen_random_uuid()) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,extensions AS $$
DECLARE w public.wallets%ROWTYPE; t public.transactions%ROWTYPE; limits JSONB;
BEGIN
 IF p_amount IS NULL OR p_amount::TEXT IN ('NaN','Infinity','-Infinity') OR p_amount<0.05 OR p_amount<>trunc(p_amount,2) OR p_destination_address IS NULL OR p_destination_address !~ '^0x[0-9a-fA-F]{40}$' OR lower(p_destination_address)='0x0000000000000000000000000000000000000000' OR p_request_id IS NULL THEN RAISE EXCEPTION 'Invalid withdrawal amount or destination'; END IF;
 SELECT * INTO STRICT w FROM public.wallets WHERE user_id=p_user_id FOR UPDATE;
 SELECT * INTO t FROM public.transactions WHERE withdrawal_request_id=p_request_id FOR UPDATE;
 IF FOUND THEN
   IF t.user_id<>p_user_id OR lower(t.destination_address)<>lower(p_destination_address) OR t.crypto_amount<>p_amount THEN RAISE EXCEPTION 'Request ID already used'; END IF;
 ELSE
   -- Internal transfers need a separate ledger flow; the chain hash already
   -- belongs to the withdrawal and cannot be credited again as a deposit.
   IF EXISTS(SELECT 1 FROM public.wallets WHERE lower(wallet_address)=lower(p_destination_address) OR lower(loss_wallet_address)=lower(p_destination_address))
    OR EXISTS(SELECT 1 FROM public.house_treasury WHERE lower(wallet_address)=lower(p_destination_address)) THEN RAISE EXCEPTION 'Use an external Polygon address for withdrawals'; END IF;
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

-- Explicit opt-in for isolated, unfunded sandbox databases only.
-- Virtual test capital is allocated through the existing room funding RPC, so
-- room reserves and dealer clearing liability stay aligned. House availability
-- is unchanged after allocation. This helper never tops up player wallets.
CREATE OR REPLACE FUNCTION public.seed_sandbox_room_bankrolls() RETURNS NUMERIC
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,extensions AS $$
DECLARE r RECORD; added NUMERIC:=0; enabled BOOLEAN;
BEGIN
 SELECT sandbox_enabled INTO enabled FROM public.deposit_configuration WHERE id=1 FOR SHARE;
 IF NOT coalesce(enabled,false) THEN RAISE EXCEPTION 'Sandbox room funding disabled'; END IF;
 PERFORM 1 FROM public.rooms WHERE id IN
  ('blackjack-vip','blackjack-classic','roulette-european','roulette-speed','baccarat-squeeze','holdem-nolimit')
  ORDER BY id FOR UPDATE;
 PERFORM 1 FROM public.house_treasury WHERE id=1 FOR UPDATE;
 FOR r IN SELECT id,greatest(50000-dealer_bankroll_usdt,0) AS shortfall FROM public.rooms WHERE id IN
  ('blackjack-vip','blackjack-classic','roulette-european','roulette-speed','baccarat-squeeze','holdem-nolimit')
  ORDER BY id LOOP
  IF r.shortfall>0 THEN
   UPDATE public.house_treasury SET balance_usdt=balance_usdt+r.shortfall WHERE id=1;
   PERFORM public.fund_live_room(r.id,r.shortfall);
   added:=added+r.shortfall;
  END IF;
 END LOOP;
 RETURN added;
END $$;
REVOKE ALL ON FUNCTION public.seed_sandbox_room_bankrolls() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.seed_sandbox_room_bankrolls() TO service_role;
-- Preserve the hardened function privileges explicitly on upgrades and reruns.
REVOKE ALL ON FUNCTION public.play_coin_flip(UUID,NUMERIC,TEXT,TEXT),public.play_live_room_round(TEXT,TEXT,NUMERIC,TEXT,TEXT) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.play_coin_flip(UUID,NUMERIC,TEXT,TEXT),public.play_live_room_round(TEXT,TEXT,NUMERIC,TEXT,TEXT) TO authenticated;
REVOKE ALL ON FUNCTION public.prepare_withdrawal_transaction(UUID,TEXT,NUMERIC,UUID) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.prepare_withdrawal_transaction(UUID,TEXT,NUMERIC,UUID) TO service_role;
DO $$ BEGIN
 IF coalesce((SELECT sandbox_enabled FROM public.deposit_configuration WHERE id=1),false) THEN
  PERFORM public.seed_sandbox_room_bankrolls();
 END IF;
END $$;
COMMIT;
