-- Corrective migration for deployed 0001..0009 databases.
-- Commit enum additions before using them in ledger writes.
BEGIN;
ALTER TYPE public.transaction_type ADD VALUE IF NOT EXISTS 'bet';
ALTER TYPE public.transaction_type ADD VALUE IF NOT EXISTS 'win';
ALTER TYPE public.transaction_type ADD VALUE IF NOT EXISTS 'payout';
ALTER TYPE public.transaction_type ADD VALUE IF NOT EXISTS 'tournament_buyin';
ALTER TYPE public.transaction_type ADD VALUE IF NOT EXISTS 'tournament_prize';
ALTER TYPE public.transaction_status ADD VALUE IF NOT EXISTS 'processing';
COMMIT;
BEGIN;
-- Each buy-in and prize has its own idempotency lane for the same entry.
DROP INDEX IF EXISTS public.tournament_prize_once;
CREATE UNIQUE INDEX tournament_prize_once ON public.transactions(tournament_entry_id)
 WHERE tournament_entry_id IS NOT NULL AND type='tournament_prize';
CREATE UNIQUE INDEX IF NOT EXISTS tournament_buyin_once ON public.transactions(tournament_entry_id)
 WHERE tournament_entry_id IS NOT NULL AND type='tournament_buyin';
UPDATE public.transactions SET type=CASE WHEN type='deposit' THEN 'win'::public.transaction_type ELSE 'bet'::public.transaction_type END
 WHERE game_round_id IS NOT NULL AND type IN ('deposit','withdrawal');
UPDATE public.transactions SET type='tournament_prize' WHERE tournament_entry_id IS NOT NULL AND type='deposit';
-- The delta trigger recomputes balance minus settled assets for every wallet update.
-- Do not write deltas twice in RPCs.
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
     p_bet_amount < 1 OR p_bet_amount > 9999999999999999.99 OR p_bet_amount <> round(p_bet_amount, 2) THEN
    RAISE EXCEPTION 'Bet must be at least 1 USDT with at most two decimal places';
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
 IF p_wager_usdt IS NULL OR p_wager_usdt::TEXT IN ('NaN','Infinity','-Infinity') OR p_wager_usdt<>trunc(p_wager_usdt,2) OR p_client_seed IS NULL OR length(p_client_seed)>128 OR p_bet_choice IS NULL THEN RAISE EXCEPTION 'Invalid wager or seed'; END IF;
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

CREATE OR REPLACE FUNCTION public.join_tournament(p_tournament_slug TEXT) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,extensions AS $$
DECLARE w public.wallets%ROWTYPE;t public.tournaments%ROWTYPE;e public.tournament_entries%ROWTYPE;n INT;nick TEXT;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to register'; END IF;
 SELECT * INTO STRICT w FROM public.wallets WHERE user_id=auth.uid() FOR UPDATE;
 SELECT * INTO STRICT t FROM public.tournaments WHERE slug=p_tournament_slug FOR UPDATE;
 SELECT * INTO e FROM public.tournament_entries WHERE tournament_id=t.id AND user_id=auth.uid();
 IF FOUND THEN RETURN to_jsonb(e); END IF;
 IF t.status<>'open' OR t.ends_at<=now() THEN RAISE EXCEPTION 'Registration closed'; END IF;
 SELECT count(*) INTO n FROM public.tournament_entries WHERE tournament_id=t.id;
 IF n>=t.max_players THEN RAISE EXCEPTION 'Tournament full'; END IF;
 IF NOT t.is_demo THEN
  IF w.balance_usdt<t.buy_in_usdt THEN RAISE EXCEPTION 'Insufficient playable balance'; END IF;
  UPDATE public.wallets SET balance_usdt=balance_usdt-t.buy_in_usdt WHERE id=w.id;
  UPDATE public.tournaments SET prize_pool_usdt=prize_pool_usdt+t.buy_in_usdt,remaining_prize_usdt=remaining_prize_usdt+t.buy_in_usdt WHERE id=t.id;
 END IF;
 SELECT nickname INTO nick FROM public.profiles WHERE id=auth.uid();
 INSERT INTO public.tournament_entries(tournament_id,user_id,nickname,chip_stack,position,is_demo)
 VALUES(t.id,auth.uid(),coalesce(nick,'Player'),t.starting_chips,n+1,t.is_demo) RETURNING * INTO e;
 INSERT INTO public.tournament_seeds(entry_id,seed) VALUES(e.id,encode(gen_random_bytes(32),'hex'));
 IF NOT t.is_demo AND t.buy_in_usdt>0 THEN
 INSERT INTO public.transactions(user_id,wallet_id,type,provider,payment_method,fiat_amount,crypto_amount,status,tournament_entry_id)
 VALUES(auth.uid(),w.id,'tournament_buyin','direct_crypto','crypto',t.buy_in_usdt,t.buy_in_usdt,'completed',e.id);
 END IF;
 RETURN to_jsonb(e);
END $$;

CREATE OR REPLACE FUNCTION public.play_tournament_hand(p_tournament_slug TEXT,p_strategy TEXT DEFAULT 'standard',p_expected_seed_hash TEXT DEFAULT NULL) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,extensions AS $$
DECLARE w public.wallets%ROWTYPE;t public.tournaments%ROWTYPE;e public.tournament_entries%ROWTYPE;rival public.tournament_entries%ROWTYPE;s public.tournament_seeds%ROWTYPE;roll INT;idx INT:=0;n INT;prize NUMERIC:=0;summary TEXT;next_seed TEXT;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to play'; END IF;
 IF p_strategy IS NULL OR p_strategy NOT IN ('standard','aggressive','conservative','finish') THEN RAISE EXCEPTION 'Invalid strategy'; END IF;
 SELECT * INTO STRICT w FROM public.wallets WHERE user_id=auth.uid() FOR UPDATE;
 SELECT * INTO STRICT t FROM public.tournaments WHERE slug=p_tournament_slug FOR UPDATE;
 PERFORM 1 FROM public.house_treasury WHERE id=1 FOR UPDATE;
 SELECT * INTO STRICT e FROM public.tournament_entries WHERE tournament_id=t.id AND user_id=auth.uid() FOR UPDATE;
 SELECT * INTO STRICT s FROM public.tournament_seeds WHERE entry_id=e.id FOR UPDATE;
 IF p_expected_seed_hash IS NOT NULL AND p_expected_seed_hash<>encode(sha256(convert_to(s.seed,'UTF8')),'hex') THEN RAISE EXCEPTION 'Commitment changed; refresh'; END IF;
 IF e.status='cashed' THEN RETURN jsonb_build_object('entry',to_jsonb(e),'summary','Prize already claimed','prize',e.prize_won_usdt); END IF;
 IF t.format='leaderboard_race' THEN
  IF now()<t.ends_at THEN RAISE EXCEPTION 'Play live rooms to score; claim after the race ends'; END IF;
  UPDATE public.tournament_entries x SET position=q.rank FROM(SELECT id,row_number() OVER(ORDER BY points DESC,id)::INT rank FROM public.tournament_entries WHERE tournament_id=t.id)q WHERE x.id=q.id;
  UPDATE public.tournaments SET status='finished' WHERE id=t.id;
  t.status:='finished';summary:='Race finished';
 ELSE
  IF t.status='open' THEN
   IF (SELECT count(*) FROM public.tournament_entries WHERE tournament_id=t.id AND status='active')<t.min_players THEN RAISE EXCEPTION 'Waiting for more players before starting'; END IF;
   UPDATE public.tournaments SET status='running' WHERE id=t.id;t.status:='running';END IF;
  IF t.status<>'finished' THEN
   IF e.status<>'active' THEN RAISE EXCEPTION 'You are eliminated; claim when the event ends'; END IF;
   SELECT count(*) INTO n FROM public.tournament_entries WHERE tournament_id=t.id AND status='active';
   IF n>1 THEN
    IF p_strategy='finish' THEN RAISE EXCEPTION 'Other players remain; finish the event before claiming'; END IF;
    SELECT * INTO rival FROM public.tournament_entries WHERE tournament_id=t.id AND status='active' AND id<>e.id ORDER BY chip_stack DESC,id LIMIT 1 FOR UPDATE;
    roll:=get_byte(sha256(convert_to(s.seed||':'||p_strategy||':'||s.nonce||':0','UTF8')),0);
    IF roll%2=0 THEN
     UPDATE public.tournament_entries SET chip_stack=chip_stack+e.chip_stack,bounties_won=bounties_won+1 WHERE id=rival.id;
     UPDATE public.tournament_entries SET chip_stack=0,status='eliminated',position=n,updated_at=now() WHERE id=e.id;
     summary:='Your stack was eliminated';
    ELSE
     UPDATE public.tournament_entries SET chip_stack=chip_stack+rival.chip_stack,bounties_won=bounties_won+1,points=points+1,updated_at=now() WHERE id=e.id;
     UPDATE public.tournament_entries SET chip_stack=0,status='eliminated',position=n WHERE id=rival.id;
     summary:='Knockout won';
    END IF;
   END IF;
   SELECT count(*) INTO n FROM public.tournament_entries WHERE tournament_id=t.id AND status='active';
   IF n=1 THEN
    UPDATE public.tournaments SET status='finished' WHERE id=t.id;t.status:='finished';
    UPDATE public.tournament_entries SET position=1 WHERE tournament_id=t.id AND status='active';
   ELSE
    UPDATE public.tournament_entries x SET position=q.rank FROM(SELECT id,row_number() OVER(ORDER BY chip_stack DESC,id)::INT rank FROM public.tournament_entries WHERE tournament_id=t.id AND status='active')q WHERE x.id=q.id;
   END IF;
  END IF;
 END IF;
 SELECT * INTO STRICT e FROM public.tournament_entries WHERE id=e.id;
 IF t.status='finished' THEN
  prize:=trunc(t.prize_pool_usdt*coalesce((t.payout_structure->>(e.position-1))::NUMERIC,0),2);
  IF prize>t.remaining_prize_usdt THEN RAISE EXCEPTION 'Prize reserve exhausted'; END IF;
  UPDATE public.tournament_entries SET status='cashed',prize_won_usdt=prize,updated_at=now() WHERE id=e.id RETURNING * INTO e;
  UPDATE public.tournaments SET remaining_prize_usdt=remaining_prize_usdt-prize WHERE id=t.id;
  IF NOT t.is_demo AND prize>0 THEN
   UPDATE public.wallets SET balance_usdt=balance_usdt+prize WHERE id=w.id;
   INSERT INTO public.transactions(user_id,wallet_id,type,provider,payment_method,fiat_amount,crypto_amount,status,tournament_entry_id)
   VALUES(auth.uid(),w.id,'tournament_prize','direct_crypto','crypto',prize,prize,'completed',e.id);
  END IF;
  summary:=coalesce(summary,'Event finished')||' / position '||e.position;
 END IF;
 next_seed:=encode(gen_random_bytes(32),'hex');
 UPDATE public.tournament_seeds SET seed=next_seed,nonce=nonce+1 WHERE entry_id=e.id;
 RETURN jsonb_build_object('entry',to_jsonb(e),'summary',summary,'prize',prize,'is_demo',t.is_demo,'server_seed',s.seed,'server_seed_hash',encode(sha256(convert_to(s.seed,'UTF8')),'hex'),'client_seed',p_strategy,'nonce',s.nonce,'next_server_seed_hash',encode(sha256(convert_to(next_seed,'UTF8')),'hex'),'next_nonce',s.nonce+1);
END $$;

CREATE OR REPLACE FUNCTION public.prepare_withdrawal_transaction(p_user_id UUID,p_destination_address TEXT,p_amount NUMERIC,p_request_id UUID DEFAULT gen_random_uuid()) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE w public.wallets%ROWTYPE; t public.transactions%ROWTYPE; limits JSONB;
BEGIN
 IF p_amount IS NULL OR p_amount::TEXT IN ('NaN','Infinity','-Infinity') OR p_amount<1 OR p_amount<>trunc(p_amount,2) OR p_destination_address IS NULL OR p_destination_address !~ '^0x[0-9a-fA-F]{40}$' OR lower(p_destination_address)='0x0000000000000000000000000000000000000000' OR p_request_id IS NULL THEN RAISE EXCEPTION 'Invalid withdrawal amount or destination'; END IF;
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

CREATE OR REPLACE FUNCTION public.claim_withdrawal(p_transaction_id UUID,p_signer_address TEXT,p_source_active BOOLEAN,p_lease UUID) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE j public.withdrawal_jobs%ROWTYPE;
BEGIN
 -- Lock the wallet before the transaction/job, as preparation and gameplay do.
 PERFORM 1 FROM public.wallets WHERE id=(SELECT wallet_id FROM public.transactions WHERE id=p_transaction_id) FOR UPDATE;
 PERFORM 1 FROM public.transactions WHERE id=p_transaction_id AND type='withdrawal' AND status::TEXT='processing' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Withdrawal is not processing'; END IF;
 SELECT * INTO STRICT j FROM public.withdrawal_jobs WHERE transaction_id=p_transaction_id FOR UPDATE;
 IF j.signed_transaction IS NOT NULL THEN RETURN to_jsonb(j); END IF;
 IF j.lease_until>now() THEN RAISE EXCEPTION 'Withdrawal is already processing; retry later'; END IF;
 UPDATE public.withdrawal_jobs SET signer_address=p_signer_address,source_active=p_source_active,lease_until=now()+interval '2 minutes',lease_token=p_lease WHERE transaction_id=p_transaction_id RETURNING * INTO j;
 RETURN to_jsonb(j);
END $$;

CREATE OR REPLACE FUNCTION public.save_signed_withdrawal(p_transaction_id UUID,p_lease UUID,p_raw TEXT,p_hash TEXT) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
BEGIN
 -- Lock the wallet before the transaction/job, as preparation and gameplay do.
 PERFORM 1 FROM public.wallets WHERE id=(SELECT wallet_id FROM public.transactions WHERE id=p_transaction_id) FOR UPDATE;
 PERFORM 1 FROM public.transactions WHERE id=p_transaction_id AND type='withdrawal' AND status::TEXT='processing' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Withdrawal is not processing'; END IF;
 PERFORM 1 FROM public.withdrawal_jobs WHERE transaction_id=p_transaction_id FOR UPDATE;
 IF p_raw IS NULL OR p_raw !~ '^0x[0-9a-fA-F]+$' OR p_hash IS NULL OR p_hash !~ '^0x[0-9a-fA-F]{64}$' THEN RAISE EXCEPTION 'Invalid signed withdrawal'; END IF;
 UPDATE public.withdrawal_jobs SET signed_transaction=p_raw,tx_hash=p_hash WHERE transaction_id=p_transaction_id AND lease_token=p_lease AND lease_until>now() AND signed_transaction IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'Signing lease expired; retry withdrawal'; END IF;
 UPDATE public.transactions SET tx_hash=p_hash WHERE id=p_transaction_id;
END $$;

CREATE OR REPLACE FUNCTION public.finalize_withdrawal_transaction(p_transaction_id UUID,p_tx_hash TEXT) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE t public.transactions%ROWTYPE; j public.withdrawal_jobs%ROWTYPE;
BEGIN
 -- Lock the wallet before the transaction/job, as preparation and gameplay do.
 PERFORM 1 FROM public.wallets WHERE id=(SELECT wallet_id FROM public.transactions WHERE id=p_transaction_id) FOR UPDATE;
 PERFORM 1 FROM public.transactions WHERE id=p_transaction_id AND type='withdrawal' AND status::TEXT='processing' FOR UPDATE;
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
 -- Lock the wallet before the transaction/job, as preparation and gameplay do.
 PERFORM 1 FROM public.wallets WHERE id=(SELECT wallet_id FROM public.transactions WHERE id=p_transaction_id) FOR UPDATE;
 PERFORM 1 FROM public.transactions WHERE id=p_transaction_id AND type='withdrawal' AND status::TEXT='processing' FOR UPDATE;
 SELECT * INTO STRICT t FROM public.transactions WHERE id=p_transaction_id FOR UPDATE;
 IF t.status='failed' THEN RETURN; END IF;
 SELECT * INTO STRICT j FROM public.withdrawal_jobs WHERE transaction_id=t.id FOR UPDATE;
 IF t.status::TEXT<>'processing' OR (j.signed_transaction IS NOT NULL AND NOT p_confirmed_revert) OR
 (j.signed_transaction IS NULL AND j.lease_until>now() AND j.lease_token IS DISTINCT FROM p_lease) THEN RAISE EXCEPTION 'Withdrawal cannot safely be refunded'; END IF;
 UPDATE public.wallets SET balance_usdt=balance_usdt+t.crypto_amount WHERE id=t.wallet_id;
 UPDATE public.transactions SET status='failed',failure_reason=left(p_reason,250) WHERE id=t.id;
 UPDATE public.withdrawal_jobs SET signer_address=NULL,lease_until=NULL WHERE transaction_id=t.id;
END $$;

-- Client checkout inserts cannot forge game/tournament/withdrawal references.
DROP POLICY IF EXISTS "Users can create pending transactions" ON public.transactions;
CREATE POLICY "Users can create pending transactions" ON public.transactions FOR INSERT TO authenticated
 WITH CHECK(auth.uid()=user_id AND type='deposit' AND status='pending' AND provider='onramper'
 AND network='polygon' AND crypto_currency='USDT' AND fiat_currency='USD'
 AND tx_hash IS NULL AND game_round_id IS NULL AND tournament_entry_id IS NULL
 AND settled_by_transaction_id IS NULL AND destination_address IS NULL AND withdrawal_request_id IS NULL
 AND failure_reason IS NULL AND EXISTS(SELECT 1 FROM public.wallets w WHERE w.id=wallet_id AND w.user_id=auth.uid()));
-- Nickname login resolves email only on the authenticated-password server path.
REVOKE ALL ON FUNCTION public.resolve_nickname(TEXT) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_nickname(TEXT) TO service_role;
-- Editable profile metadata cannot impersonate verification or balances.
REVOKE UPDATE ON public.profiles FROM PUBLIC,anon,authenticated;
GRANT UPDATE(nickname,country,us_state) ON public.profiles TO authenticated;
-- Harden all definer paths, including legacy trigger functions. Explicit public
-- remains available; pg_catalog first prevents built-in name shadowing.
REVOKE CREATE ON SCHEMA public FROM PUBLIC,anon,authenticated;
DO $$ DECLARE f RECORD; BEGIN
 FOR f IN SELECT p.oid::regprocedure signature FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname='public' AND p.prosecdef LOOP
  EXECUTE format('ALTER FUNCTION %s SET search_path = pg_catalog, public, extensions',f.signature);
 END LOOP;
END $$;
COMMIT;
