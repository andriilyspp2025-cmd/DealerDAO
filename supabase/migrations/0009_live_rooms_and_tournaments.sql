BEGIN;
-- No auth users or spendable funds are fabricated by seeding.
ALTER TABLE public.rooms ADD COLUMN IF NOT EXISTS min_bet_usdt NUMERIC(18,2),
 ADD COLUMN IF NOT EXISTS max_bet_usdt NUMERIC(18,2),
 ADD COLUMN IF NOT EXISTS dealer_bankroll_usdt NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK(dealer_bankroll_usdt>=0),
 ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'live';
INSERT INTO public.rooms(id,title,game_type,dealer_name,min_bet_usdt,max_bet_usdt,status,is_live)
VALUES('blackjack-vip','Blackjack VIP','blackjack','Marcus',5,500,'live',true),
 ('roulette-european','European Roulette','roulette','Elena',1,100,'live',true),
 ('baccarat-squeeze','Baccarat Squeeze','baccarat','Sophia',5,500,'live',true),
 ('holdem-nolimit','No Limit Holdem','holdem','Alex',5,500,'live',true),
 ('blackjack-classic','Blackjack Classic','blackjack','David',1,100,'live',true),
 ('roulette-speed','Speed Roulette','roulette','Emma',1,100,'live',true)
ON CONFLICT(id) DO UPDATE SET game_type=excluded.game_type,
 min_bet_usdt=coalesce(rooms.min_bet_usdt,excluded.min_bet_usdt),max_bet_usdt=coalesce(rooms.max_bet_usdt,excluded.max_bet_usdt);
UPDATE public.rooms SET min_bet_usdt=coalesce(min_bet_usdt,1),max_bet_usdt=coalesce(max_bet_usdt,100) WHERE min_bet_usdt IS NULL OR max_bet_usdt IS NULL;
ALTER TABLE public.rooms ALTER COLUMN min_bet_usdt SET DEFAULT 1,ALTER COLUMN min_bet_usdt SET NOT NULL,
 ALTER COLUMN max_bet_usdt SET DEFAULT 100,ALTER COLUMN max_bet_usdt SET NOT NULL;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
REVOKE INSERT,UPDATE,DELETE ON public.rooms FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.rooms TO anon,authenticated,service_role;
DROP POLICY IF EXISTS live_rooms_read ON public.rooms;
CREATE POLICY live_rooms_read ON public.rooms FOR SELECT USING(true);
ALTER TABLE public.house_treasury ADD COLUMN IF NOT EXISTS dealer_clearing_liability_usdt NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK(dealer_clearing_liability_usdt>=0);

DO $$ DECLARE c RECORD; BEGIN
 FOR c IN SELECT conname FROM pg_constraint WHERE conrelid='public.game_rounds'::regclass AND contype='c' LOOP
  EXECUTE format('ALTER TABLE public.game_rounds DROP CONSTRAINT %I',c.conname);
 END LOOP;
END $$;
ALTER TABLE public.game_rounds ALTER COLUMN choice DROP NOT NULL, ALTER COLUMN outcome DROP NOT NULL;
ALTER TABLE public.game_rounds ADD COLUMN IF NOT EXISTS room_id TEXT REFERENCES public.rooms(id),
 ADD COLUMN IF NOT EXISTS bet_choice TEXT, ADD COLUMN IF NOT EXISTS wager_usdt NUMERIC(18,2),
 ADD COLUMN IF NOT EXISTS payout_multiplier NUMERIC, ADD COLUMN IF NOT EXISTS payout_usdt NUMERIC(18,2),
 ADD COLUMN IF NOT EXISTS outcome_summary TEXT, ADD COLUMN IF NOT EXISTS cv_telemetry JSONB,
 ADD COLUMN IF NOT EXISTS client_seed TEXT, ADD COLUMN IF NOT EXISTS nonce BIGINT;
ALTER TABLE public.game_rounds ADD CONSTRAINT game_rounds_valid CHECK(
 bet_amount>=1 AND payout_total>=0 AND paid_from_loss_pool>=0 AND paid_from_house>=0 AND
 (game_type='coin_flip' AND choice IN ('heads','tails') AND outcome IN ('heads','tails') AND choice IS NOT NULL AND outcome IS NOT NULL AND won=(choice=outcome) AND payout_total=CASE WHEN won THEN bet_amount*2 ELSE 0 END AND paid_from_loss_pool+paid_from_house=CASE WHEN won THEN bet_amount ELSE 0 END
 OR game_type='dealer_table'
 OR game_type IN ('blackjack','roulette','baccarat','holdem') AND room_id IS NOT NULL AND wager_usdt IS NOT NULL AND payout_usdt IS NOT NULL AND payout_multiplier IS NOT NULL AND wager_usdt=bet_amount AND payout_usdt=payout_total AND payout_multiplier>=0 AND won=(payout_total>bet_amount)));
-- Zero-net pushes still receive an audit transaction; external amounts stay positive.
DO $$ DECLARE c RECORD; BEGIN
 FOR c IN SELECT conname FROM pg_constraint WHERE conrelid='public.transactions'::regclass AND contype='c' AND (pg_get_constraintdef(oid) LIKE '%fiat_amount%' OR pg_get_constraintdef(oid) LIKE '%crypto_amount%') LOOP EXECUTE format('ALTER TABLE public.transactions DROP CONSTRAINT %I',c.conname);END LOOP;
END $$;
ALTER TABLE public.transactions ADD CONSTRAINT transactions_fiat_positive CHECK(fiat_amount>0 OR(fiat_amount=0 AND crypto_amount=0 AND game_round_id IS NOT NULL)),
 ADD CONSTRAINT transactions_crypto_positive CHECK(crypto_amount>0 OR(crypto_amount=0 AND fiat_amount=0 AND game_round_id IS NOT NULL));
CREATE TABLE IF NOT EXISTS public.live_room_seeds(user_id UUID NOT NULL REFERENCES auth.users(id),room_id TEXT NOT NULL REFERENCES public.rooms(id),seed TEXT NOT NULL,nonce BIGINT NOT NULL DEFAULT 0,PRIMARY KEY(user_id,room_id));
ALTER TABLE public.live_room_seeds ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.live_room_seeds FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.live_room_commitment(p_room_slug TEXT) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,extensions AS $$
DECLARE s public.live_room_seeds%ROWTYPE;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to play'; END IF;
 INSERT INTO public.live_room_seeds(user_id,room_id,seed) VALUES(auth.uid(),p_room_slug,encode(gen_random_bytes(32),'hex')) ON CONFLICT DO NOTHING;
 SELECT * INTO STRICT s FROM public.live_room_seeds WHERE user_id=auth.uid() AND room_id=p_room_slug;
 RETURN jsonb_build_object('server_seed_hash',encode(sha256(convert_to(s.seed,'UTF8')),'hex'),'nonce',s.nonce);
END $$;

CREATE OR REPLACE FUNCTION public.card_codes(cards INT[]) RETURNS JSONB LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $$
 SELECT coalesce(jsonb_agg(substr('23456789TJQKA',c%13+1,1)||substr('CDHS',c/13+1,1)),'[]') FROM unnest(cards) c
$$;
CREATE OR REPLACE FUNCTION public.blackjack_total(cards INT[]) RETURNS INT LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $$
DECLARE total INT:=0; aces INT:=0; c INT;
BEGIN FOREACH c IN ARRAY cards LOOP
 IF c%13=12 THEN total:=total+11;aces:=aces+1; ELSE total:=total+least(c%13+2,10); END IF;
 END LOOP;
 WHILE total>21 AND aces>0 LOOP total:=total-10;aces:=aces-1; END LOOP;
 RETURN total;
END $$;
CREATE OR REPLACE FUNCTION public.baccarat_total(cards INT[]) RETURNS INT LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $$
 SELECT coalesce(sum(CASE WHEN c%13=12 THEN 1 WHEN c%13>=8 THEN 0 ELSE c%13+2 END),0)::INT%10 FROM unnest(cards) c
$$;
-- Rank five cards lexicographically: category then five base-15 kickers.
CREATE OR REPLACE FUNCTION public.poker_five(cards INT[]) RETURNS BIGINT LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $$
DECLARE ranks INT[]; counts INT[]; ordered INT[]; cat INT:=0; high INT:=0; flush BOOLEAN; score BIGINT; r INT; i INT;
BEGIN
 SELECT array_agg(rank ORDER BY n DESC,rank DESC),array_agg(n ORDER BY n DESC,rank DESC) INTO ranks,counts FROM(SELECT c%13+2 rank,count(*)::INT n FROM unnest(cards)c GROUP BY c%13+2)q;
 SELECT count(DISTINCT c/13)=1 INTO flush FROM unnest(cards)c;
 IF cardinality(ranks)=5 THEN
  SELECT array_agg(v ORDER BY v DESC) INTO ordered FROM unnest(ranks)v;
  IF ordered[1]-ordered[5]=4 THEN high:=ordered[1]; ELSIF ordered=ARRAY[14,5,4,3,2] THEN high:=5; END IF;
 END IF;
 IF flush AND high>0 THEN cat:=8;ranks:=ARRAY[high];
 ELSIF counts[1]=4 THEN cat:=7;
 ELSIF counts[1]=3 AND counts[2]=2 THEN cat:=6;
 ELSIF flush THEN cat:=5;
 ELSIF high>0 THEN cat:=4;ranks:=ARRAY[high];
 ELSIF counts[1]=3 THEN cat:=3;
 ELSIF counts[1]=2 AND counts[2]=2 THEN cat:=2;
 ELSIF counts[1]=2 THEN cat:=1; END IF;
 score:=cat;
 FOR i IN 1..5 LOOP score:=score*15+coalesce(ranks[i],0); END LOOP;
 RETURN score;
END $$;
CREATE OR REPLACE FUNCTION public.poker_seven(cards INT[]) RETURNS BIGINT LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog,public AS $$
DECLARE i INT;j INT;k INT;l INT;m INT; best BIGINT:=0;
BEGIN FOR i IN 1..3 LOOP FOR j IN i+1..4 LOOP FOR k IN j+1..5 LOOP FOR l IN k+1..6 LOOP FOR m IN l+1..7 LOOP
 best:=greatest(best,public.poker_five(ARRAY[cards[i],cards[j],cards[k],cards[l],cards[m]]));
 END LOOP;END LOOP;END LOOP;END LOOP;END LOOP;RETURN best;END $$;
CREATE OR REPLACE FUNCTION public.live_game_result(p_game TEXT,p_choice TEXT,p_seed TEXT,p_client TEXT,p_nonce BIGINT) RETURNS JSONB
LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog,public AS $$
DECLARE deck INT[]; player INT[]; dealer INT[]; board INT[]; a INT;b INT;third INT;idx INT:=5;mult NUMERIC:=0;sector INT;red BOOLEAN;summary TEXT; telemetry JSONB;pa BIGINT;pb BIGINT;
BEGIN
 SELECT array_agg(c ORDER BY sha256(convert_to(p_seed||':'||p_client||':'||p_nonce||':'||c,'UTF8')),c) INTO deck FROM generate_series(0,51)c;
 IF p_game='blackjack' THEN
  IF p_choice<>'main' THEN RAISE EXCEPTION 'Invalid blackjack bet'; END IF;
  player:=deck[1:2];dealer:=deck[3:4];a:=public.blackjack_total(player);b:=public.blackjack_total(dealer);
  IF a=21 OR b=21 THEN mult:=CASE WHEN a=b THEN 1 WHEN a=21 THEN 2.5 ELSE 0 END;
  ELSE
   WHILE public.blackjack_total(player)<17 LOOP player:=array_append(player,deck[idx]);idx:=idx+1;END LOOP;
   WHILE public.blackjack_total(dealer)<17 LOOP dealer:=array_append(dealer,deck[idx]);idx:=idx+1;END LOOP;
   a:=public.blackjack_total(player);b:=public.blackjack_total(dealer);
   mult:=CASE WHEN a>21 THEN 0 WHEN b>21 OR a>b THEN 2 WHEN a=b THEN 1 ELSE 0 END;
  END IF;
  summary:='Player '||a||' / Dealer '||b;
  telemetry:=jsonb_build_object('player_cards',public.card_codes(player),'dealer_cards',public.card_codes(dealer),'player_total',a,'dealer_total',b);
 ELSIF p_game='roulette' THEN
  IF p_choice NOT IN ('red','black','even','odd','green_zero') THEN RAISE EXCEPTION 'Invalid roulette bet'; END IF;
  -- Rejection sampling eliminates modulo bias for 37 pockets.
  idx:=0;LOOP sector:=get_byte(sha256(convert_to(p_seed||':'||p_client||':'||p_nonce||':wheel:'||idx,'UTF8')),0);EXIT WHEN sector<222;idx:=idx+1;END LOOP;sector:=sector%37;
  red:=sector=ANY(ARRAY[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
  mult:=CASE WHEN sector=0 AND p_choice='green_zero' THEN 36 WHEN sector<>0 AND ((p_choice='red' AND red) OR (p_choice='black' AND NOT red) OR(p_choice='even' AND sector%2=0) OR(p_choice='odd' AND sector%2=1)) THEN 2 ELSE 0 END;
  summary:='Pocket '||sector||' '||CASE WHEN sector=0 THEN 'green' WHEN red THEN 'red' ELSE 'black' END;
  telemetry:=jsonb_build_object('wheel_sector',sector,'pocket_color',CASE WHEN sector=0 THEN 'green' WHEN red THEN 'red' ELSE 'black' END);
 ELSIF p_game='baccarat' THEN
  IF p_choice NOT IN ('player','banker','tie') THEN RAISE EXCEPTION 'Invalid baccarat bet'; END IF;
  player:=deck[1:2];dealer:=deck[3:4];a:=public.baccarat_total(player);b:=public.baccarat_total(dealer);third:=-1;
  IF a<8 AND b<8 THEN
   IF a<=5 THEN player:=array_append(player,deck[idx]);third:=public.baccarat_total(ARRAY[deck[idx]]);idx:=idx+1;END IF;
   IF (third=-1 AND b<=5) OR(third<>-1 AND (b<=2 OR(b=3 AND third<>8) OR(b=4 AND third BETWEEN 2 AND 7) OR(b=5 AND third BETWEEN 4 AND 7) OR(b=6 AND third IN (6,7)))) THEN dealer:=array_append(dealer,deck[idx]);END IF;
  END IF;
  a:=public.baccarat_total(player);b:=public.baccarat_total(dealer);
  mult:=CASE WHEN a=b THEN CASE WHEN p_choice='tie' THEN 9 ELSE 1 END WHEN p_choice='player' AND a>b THEN 2 WHEN p_choice='banker' AND b>a THEN 1.95 ELSE 0 END;
  summary:='Player '||a||' / Banker '||b;
  telemetry:=jsonb_build_object('player_cards',public.card_codes(player),'banker_cards',public.card_codes(dealer),'player_total',a,'banker_total',b);
 ELSIF p_game='holdem' THEN
  IF p_choice<>'player' THEN RAISE EXCEPTION 'Invalid holdem bet'; END IF;
  player:=deck[1:2];dealer:=deck[3:4];board:=deck[5:9];pa:=public.poker_seven(player||board);pb:=public.poker_seven(dealer||board);
  mult:=CASE WHEN pa>pb THEN 2 WHEN pa=pb THEN 1 ELSE 0 END;
  summary:=CASE WHEN pa>pb THEN 'Player wins showdown' WHEN pa=pb THEN 'Split pot' ELSE 'Dealer wins showdown' END;
  telemetry:=jsonb_build_object('player_cards',public.card_codes(player),'dealer_cards',public.card_codes(dealer),'board_cards',public.card_codes(board),'player_rank',pa,'dealer_rank',pb);
 ELSE RAISE EXCEPTION 'Unsupported game'; END IF;
 RETURN jsonb_build_object('payout_multiplier',mult,'outcome_summary',summary,'cv_telemetry',telemetry||jsonb_build_object('source','simulated','confidence',99.4));
END $$;
CREATE TABLE IF NOT EXISTS public.tournaments(
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),slug TEXT UNIQUE NOT NULL,title TEXT NOT NULL,
 format TEXT NOT NULL CHECK(format IN ('elimination','leaderboard_race')),game_type TEXT NOT NULL,
 buy_in_usdt NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK(buy_in_usdt>=0),prize_pool_usdt NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK(prize_pool_usdt>=0),
 remaining_prize_usdt NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK(remaining_prize_usdt>=0),
 starting_chips BIGINT NOT NULL DEFAULT 250000,max_players INT NOT NULL DEFAULT 100,min_players INT NOT NULL DEFAULT 2,
 status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','running','finished')),
 is_demo BOOLEAN NOT NULL DEFAULT true,ends_at TIMESTAMPTZ NOT NULL DEFAULT now()+interval '7 days',
 stream_embed_url TEXT NOT NULL DEFAULT 'https://www.youtube.com/embed/jvHrUnuLFuk?si=Kciso9CBRpCybBM9&start=840',
 payout_structure JSONB NOT NULL DEFAULT '[0.45,0.27,0.18,0.05,0.05]');
CREATE TABLE IF NOT EXISTS public.tournament_entries(
 id UUID PRIMARY KEY DEFAULT gen_random_uuid(),tournament_id UUID NOT NULL REFERENCES public.tournaments(id),user_id UUID REFERENCES auth.users(id),
 nickname TEXT NOT NULL,chip_stack BIGINT NOT NULL DEFAULT 250000 CHECK(chip_stack>=0),points NUMERIC NOT NULL DEFAULT 0,
 bounties_won INT NOT NULL DEFAULT 0,position INT,status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','eliminated','cashed')),
 prize_won_usdt NUMERIC(18,2) NOT NULL DEFAULT 0,is_demo BOOLEAN NOT NULL DEFAULT true,updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
 UNIQUE(tournament_id,user_id));
CREATE TABLE IF NOT EXISTS public.tournament_seeds(entry_id UUID PRIMARY KEY REFERENCES public.tournament_entries(id) ON DELETE CASCADE,seed TEXT NOT NULL,nonce BIGINT NOT NULL DEFAULT 0);
ALTER TABLE public.tournament_seeds ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.tournament_seeds FROM PUBLIC,anon,authenticated;
ALTER TABLE public.tournaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournament_entries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.tournaments,public.tournament_entries FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.tournaments,public.tournament_entries TO anon,authenticated,service_role;
DROP POLICY IF EXISTS tournaments_read ON public.tournaments;
CREATE POLICY tournaments_read ON public.tournaments FOR SELECT USING(true);
DROP POLICY IF EXISTS entries_read ON public.tournament_entries;
CREATE POLICY entries_read ON public.tournament_entries FOR SELECT USING(true);
INSERT INTO public.tournaments(slug,title,format,game_type,prize_pool_usdt,remaining_prize_usdt)
VALUES('nlh-main-event','$8K NLH Main Event Showcase / High-Roller Knockout Arena','elimination','holdem',8000,8000),
 ('live-rooms-race','Live Rooms Multiplier Race','leaderboard_race','all',1000,1000)
ON CONFLICT(slug) DO NOTHING;
INSERT INTO public.tournament_entries(tournament_id,nickname,chip_stack,points,bounties_won,position,is_demo)
SELECT t.id,n.name,n.chips,n.points,n.bounties,n.position,true FROM public.tournaments t CROSS JOIN
 (VALUES('RiverFox',420000,920,3,1),('NovaAce',310000,760,2,2),('ChipPilot',250000,580,1,3),('QuietKing',120000,320,0,4),('LastOrbit',45000,180,0,5))n(name,chips,points,bounties,position)
WHERE t.is_demo AND NOT EXISTS(SELECT 1 FROM public.tournament_entries e WHERE e.tournament_id=t.id);
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS tournament_entry_id UUID REFERENCES public.tournament_entries(id);
CREATE UNIQUE INDEX IF NOT EXISTS tournament_prize_once ON public.transactions(tournament_entry_id) WHERE tournament_entry_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.fund_live_room(p_room_slug TEXT,p_amount NUMERIC,p_dealer_id UUID DEFAULT NULL) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
BEGIN
 IF p_amount IS NULL OR p_amount<=0 OR p_amount<>trunc(p_amount,2) OR p_amount::TEXT IN ('NaN','Infinity') THEN RAISE EXCEPTION 'Invalid funding'; END IF;
 PERFORM 1 FROM public.rooms WHERE id=p_room_slug FOR UPDATE;IF NOT FOUND THEN RAISE EXCEPTION 'Unknown room'; END IF;
 PERFORM 1 FROM public.house_treasury WHERE id=1 FOR UPDATE;
 IF p_dealer_id IS NOT NULL THEN INSERT INTO public.dealers(id,status) VALUES(p_dealer_id,'active') ON CONFLICT(id) DO NOTHING; END IF;
 UPDATE public.house_treasury SET balance_usdt=balance_usdt-p_amount,dealer_clearing_liability_usdt=dealer_clearing_liability_usdt+p_amount WHERE id=1;
 UPDATE public.rooms SET dealer_bankroll_usdt=dealer_bankroll_usdt+p_amount,dealer_id=coalesce(p_dealer_id,dealer_id) WHERE id=p_room_slug;
END $$;
CREATE OR REPLACE FUNCTION public.fund_tournament(p_slug TEXT,p_amount NUMERIC,p_buy_in NUMERIC DEFAULT 0) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE t public.tournaments%ROWTYPE;
BEGIN
 IF p_amount IS NULL OR p_amount<=0 OR p_amount<>trunc(p_amount,2) OR p_amount::TEXT IN ('NaN','Infinity') OR p_buy_in IS NULL OR p_buy_in::TEXT IN ('NaN','Infinity','-Infinity') OR p_buy_in<0 OR p_buy_in<>trunc(p_buy_in,2) THEN RAISE EXCEPTION 'Invalid funding'; END IF;
 SELECT * INTO STRICT t FROM public.tournaments WHERE slug=p_slug FOR UPDATE;
 IF t.status<>'open' OR t.ends_at<=now() OR NOT t.is_demo THEN RAISE EXCEPTION 'Tournament already activated'; END IF;
 PERFORM 1 FROM public.house_treasury WHERE id=1 FOR UPDATE;
 UPDATE public.house_treasury SET balance_usdt=balance_usdt-p_amount WHERE id=1;
 DELETE FROM public.tournament_entries WHERE tournament_id=t.id;
 UPDATE public.tournaments SET is_demo=false,prize_pool_usdt=p_amount,remaining_prize_usdt=p_amount,buy_in_usdt=p_buy_in WHERE id=t.id;
END $$;
REVOKE ALL ON FUNCTION public.fund_live_room(TEXT,NUMERIC,UUID),public.fund_tournament(TEXT,NUMERIC,NUMERIC) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.fund_live_room(TEXT,NUMERIC,UUID),public.fund_tournament(TEXT,NUMERIC,NUMERIC) TO service_role;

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
 VALUES(auth.uid(),w.id,(CASE WHEN payout>=p_wager_usdt THEN 'deposit' ELSE 'withdrawal' END)::public.transaction_type,'direct_crypto','crypto',abs(payout-p_wager_usdt),abs(payout-p_wager_usdt),'completed',rid);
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
 INSERT INTO public.transactions(user_id,wallet_id,type,provider,payment_method,fiat_amount,crypto_amount,status)
 VALUES(auth.uid(),w.id,'withdrawal','direct_crypto','crypto',t.buy_in_usdt,t.buy_in_usdt,'completed');
 END IF;
 RETURN to_jsonb(e);
END $$;
CREATE OR REPLACE FUNCTION public.tournament_commitment(p_tournament_slug TEXT) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE s public.tournament_seeds%ROWTYPE;
BEGIN
 SELECT s2.* INTO STRICT s FROM public.tournament_seeds s2 JOIN public.tournament_entries e ON e.id=s2.entry_id JOIN public.tournaments t ON t.id=e.tournament_id WHERE t.slug=p_tournament_slug AND e.user_id=auth.uid();
 RETURN jsonb_build_object('server_seed_hash',encode(sha256(convert_to(s.seed,'UTF8')),'hex'),'nonce',s.nonce);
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
   VALUES(auth.uid(),w.id,'deposit','direct_crypto','crypto',prize,prize,'completed',e.id);
  END IF;
  summary:=coalesce(summary,'Event finished')||' / position '||e.position;
 END IF;
 next_seed:=encode(gen_random_bytes(32),'hex');
 UPDATE public.tournament_seeds SET seed=next_seed,nonce=nonce+1 WHERE entry_id=e.id;
 RETURN jsonb_build_object('entry',to_jsonb(e),'summary',summary,'prize',prize,'is_demo',t.is_demo,'server_seed',s.seed,'server_seed_hash',encode(sha256(convert_to(s.seed,'UTF8')),'hex'),'client_seed',p_strategy,'nonce',s.nonce,'next_server_seed_hash',encode(sha256(convert_to(next_seed,'UTF8')),'hex'),'next_nonce',s.nonce+1);
END $$;
REVOKE ALL ON FUNCTION public.live_room_commitment(TEXT),public.play_live_room_round(TEXT,TEXT,NUMERIC,TEXT,TEXT),public.join_tournament(TEXT),public.tournament_commitment(TEXT),public.play_tournament_hand(TEXT,TEXT,TEXT) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.live_room_commitment(TEXT),public.play_live_room_round(TEXT,TEXT,NUMERIC,TEXT,TEXT),public.join_tournament(TEXT),public.tournament_commitment(TEXT),public.play_tournament_hand(TEXT,TEXT,TEXT) TO authenticated;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM pg_publication WHERE pubname='supabase_realtime') THEN
  IF NOT EXISTS(SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='tournament_entries') THEN ALTER PUBLICATION supabase_realtime ADD TABLE public.tournament_entries; END IF;
  IF NOT EXISTS(SELECT 1 FROM pg_publication_tables WHERE pubname='supabase_realtime' AND schemaname='public' AND tablename='rooms') THEN ALTER PUBLICATION supabase_realtime ADD TABLE public.rooms; END IF;
 END IF;
END $$;
COMMIT;
