-- MANUAL TEST FIXTURE ONLY. Never run against a funded production database.
-- Requires an explicitly enabled, isolated sandbox. No helper/API is installed.
BEGIN;
DO $$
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
 RAISE NOTICE 'Allocated % virtual USDT to isolated sandbox room reserves',added;
END $$;
COMMIT;
