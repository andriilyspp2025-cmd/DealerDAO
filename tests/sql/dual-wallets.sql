\set ON_ERROR_STOP on
-- Run after 0003 and 0004 (twice) on a disposable PostgreSQL database.
INSERT INTO auth.users(id) VALUES ('11111111-1111-4111-8111-111111111111'), ('22222222-2222-4222-8222-222222222222') ON CONFLICT DO NOTHING;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', false);
SELECT set_config('request.jwt.claim.role', 'authenticated', false);
GRANT SELECT ON public.wallets, public.transactions TO authenticated;

DO $$
DECLARE w public.wallets%ROWTYPE; r JSONB; s TEXT; side TEXT; total NUMERIC; n INTEGER;
BEGIN
  SELECT * INTO w FROM public.wallets WHERE user_id = auth.uid();
  ASSERT NOT w.is_hd_derived AND w.hd_derivation_path = 'm/44''/60''/0''/0/' || w.derivation_index::TEXT, 'HD audit paths on legacy/new rows';
  ASSERT w.derivation_index > 0 AND length(w.loss_wallet_address) = 42 AND w.loss_wallet_address <> w.wallet_address, 'dual vault provisioning';
  ASSERT w.loss_wallet_address = '0x' || substring(md5(w.user_id::TEXT || 'dealerdao_loss_vault_1') || md5(w.user_id::TEXT || 'dealerdao_loss_vault_2') FROM 1 FOR 40), 'deterministic loss address';
  ASSERT public.ensure_user_wallet(w.user_id) = w.id, 'idempotent provisioning';
  UPDATE public.wallets SET balance_usdt = 100, loss_pool_usdt = 0, onchain_settled_usdt = 40 WHERE id = w.id;
  ASSERT (SELECT unsettled_delta_usdt FROM public.wallets WHERE id = w.id) = 60, 'deposit delta trigger';
  PERFORM public.get_coin_flip_commitment(w.user_id);
  -- Force a known committed loss, then win it back entirely from the loss pool.
  FOR n IN 1..3 LOOP
    s := 'test-seed-' || n;
    UPDATE public.coin_flip_seeds SET server_seed = s, server_seed_hash = encode(sha256(convert_to(s, 'UTF8')), 'hex') WHERE user_id = w.user_id;
    side := CASE WHEN get_byte(sha256(convert_to(s || ':outcome', 'UTF8')),0) % 2 = 0 THEN 'heads' ELSE 'tails' END;
    IF n = 1 THEN side := CASE WHEN side = 'heads' THEN 'tails' ELSE 'heads' END; END IF;
    r := public.play_coin_flip(w.user_id, 10, side, public.get_coin_flip_commitment(w.user_id));
    IF n = 1 THEN
      ASSERT NOT (r->>'won')::BOOLEAN AND (r->>'new_balance')::NUMERIC = 90 AND (r->>'new_loss_pool')::NUMERIC = 10, 'loss isolation';
      ASSERT (r->>'house_balance')::NUMERIC = 100000, 'loss never credits house';
    ELSIF n = 2 THEN
      ASSERT (r->>'won')::BOOLEAN AND (r->>'paid_from_loss_pool')::NUMERIC = 10 AND (r->>'paid_from_house')::NUMERIC = 0, 'loss pool first';
    ELSE
      ASSERT (r->>'paid_from_loss_pool')::NUMERIC = 0 AND (r->>'paid_from_house')::NUMERIC = 10, 'house fallback';
    END IF;
    ASSERT r->>'server_seed' = s AND r->>'server_seed_hash' = encode(sha256(convert_to(s,'UTF8')),'hex'), 'seed reveal';
    ASSERT r->>'server_seed_hash' <> r->>'next_server_seed_hash', 'rotate commitment';
    ASSERT (SELECT unsettled_delta_usdt = balance_usdt - onchain_settled_usdt FROM public.wallets WHERE id = w.id), 'delta invariant';
    SELECT balance_usdt + loss_pool_usdt + (SELECT balance_usdt FROM public.house_treasury) INTO total FROM public.wallets WHERE id = w.id;
    ASSERT total = 100100, 'conservation of book funds';
  END LOOP;
  -- Partial loss pool with house covering only the deficit.
  UPDATE public.wallets SET loss_pool_usdt = 3 WHERE id = w.id;
  s := 'split-seed';
  UPDATE public.coin_flip_seeds SET server_seed = s, server_seed_hash = encode(sha256(convert_to(s,'UTF8')),'hex') WHERE user_id = w.user_id;
  side := CASE WHEN get_byte(sha256(convert_to(s || ':outcome','UTF8')),0) % 2 = 0 THEN 'heads' ELSE 'tails' END;
  r := public.play_coin_flip(w.user_id, 10, side);
  ASSERT (r->>'paid_from_loss_pool')::NUMERIC = 3 AND (r->>'paid_from_house')::NUMERIC = 7 AND (r->>'new_loss_pool')::NUMERIC = 0, 'split waterfall';
  ASSERT (SELECT count(*) FROM public.game_rounds) = 4 AND (SELECT count(*) FROM public.transactions WHERE game_round_id IS NOT NULL) = 4, 'round ledger atomicity';
END $$;

-- Ownership, validation, liquidity, stale commitments, and rollback checks.
DO $$
DECLARE w public.wallets%ROWTYPE; before_hash TEXT; rounds INTEGER; value NUMERIC;
BEGIN
  SELECT * INTO w FROM public.wallets WHERE user_id = auth.uid();
  SELECT count(*) INTO rounds FROM public.game_rounds;
  before_hash := public.get_coin_flip_commitment(w.user_id);
  BEGIN
    PERFORM public.play_coin_flip('22222222-2222-4222-8222-222222222222', 1, 'heads');
    RAISE EXCEPTION 'ownership check missing';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  FOREACH value IN ARRAY ARRAY[0::NUMERIC, -1, 1.001, 'NaN'::NUMERIC, 'Infinity'::NUMERIC, NULL::NUMERIC] LOOP
    BEGIN
      PERFORM public.play_coin_flip(w.user_id, value, 'heads');
      RAISE EXCEPTION 'invalid amount accepted' USING ERRCODE = 'XX000';
    EXCEPTION WHEN raise_exception THEN NULL; END;
  END LOOP;
  BEGIN
    PERFORM public.play_coin_flip(w.user_id, 1, 'edge');
    RAISE EXCEPTION 'invalid side accepted' USING ERRCODE = 'XX000';
  EXCEPTION WHEN raise_exception THEN NULL; END;
  BEGIN
    PERFORM public.play_coin_flip(w.user_id, 9999, 'heads');
    RAISE EXCEPTION 'insufficient funds accepted' USING ERRCODE = 'XX000';
  EXCEPTION WHEN raise_exception THEN NULL; END;
  BEGIN
    PERFORM public.play_coin_flip(w.user_id, 1, 'heads', repeat('0',64));
    RAISE EXCEPTION 'stale commitment accepted' USING ERRCODE = 'XX000';
  EXCEPTION WHEN raise_exception THEN NULL; END;
  UPDATE public.house_treasury SET balance_usdt = 0;
  UPDATE public.wallets SET loss_pool_usdt = 0 WHERE id = w.id;
  BEGIN
    PERFORM public.play_coin_flip(w.user_id, 1, 'heads');
    RAISE EXCEPTION 'insufficient liquidity accepted' USING ERRCODE = 'XX000';
  EXCEPTION WHEN raise_exception THEN NULL; END;
  ASSERT public.get_coin_flip_commitment(w.user_id) = before_hash, 'rejected rounds preserve commitment';
  ASSERT (SELECT count(*) FROM public.game_rounds) = rounds, 'rejected rounds write no log';
  ASSERT (SELECT balance_usdt FROM public.wallets WHERE id = w.id) = w.balance_usdt, 'rejected rounds preserve active balance';
END $$;

SET ROLE authenticated;
DO $$
BEGIN
  ASSERT (SELECT count(*) FROM public.wallets) = 1, 'wallet ownership RLS';
  ASSERT (SELECT count(*) FROM public.house_treasury) = 1, 'read house';
  ASSERT (SELECT count(*) FROM public.game_rounds) = 4, 'read own rounds';
  BEGIN
    PERFORM server_seed FROM public.coin_flip_seeds;
    RAISE EXCEPTION 'private seed readable' USING ERRCODE = 'XX000';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    UPDATE public.house_treasury SET balance_usdt = 999;
    RAISE EXCEPTION 'house writable' USING ERRCODE = 'XX000';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SELECT set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', false);
SET ROLE authenticated;
DO $$ BEGIN ASSERT (SELECT count(*) FROM public.game_rounds) = 0, 'cannot read others rounds'; END $$;
RESET ROLE;
SELECT 'dual-wallet SQL assertions passed' AS result;

DO $$
DECLARE w public.wallets%ROWTYPE; updated public.wallets%ROWTYPE;
BEGIN
  SELECT * INTO w FROM public.wallets WHERE user_id = '11111111-1111-4111-8111-111111111111';
  updated := public.upgrade_wallet_to_hd(w.user_id, '0x70997970C51812dc3A010C7d01b50e0d17dc79C8', '0x40FBBE484b8Ee6139Af08446950B088e10b2306A');
  ASSERT updated.is_hd_derived AND updated.balance_usdt = w.balance_usdt AND updated.loss_pool_usdt = w.loss_pool_usdt, 'upgrade preserves funds';
  ASSERT updated.hd_derivation_path = w.hd_derivation_path AND updated.derivation_index = w.derivation_index, 'upgrade preserves paths';
  PERFORM public.upgrade_wallet_to_hd(w.user_id, updated.wallet_address, updated.loss_wallet_address);
  BEGIN
    PERFORM public.upgrade_wallet_to_hd(w.user_id, w.wallet_address, w.loss_wallet_address);
    RAISE EXCEPTION 're-key accepted' USING ERRCODE = 'XX000';
  EXCEPTION WHEN raise_exception THEN NULL; END;
  PERFORM public.upgrade_house_to_hd('0x98e503f35D0a019cB0a251aD243a4cCFCF371F46');
END $$;
SET ROLE authenticated;
DO $$ BEGIN
  BEGIN
    PERFORM public.upgrade_wallet_to_hd(auth.uid(), '0x70997970C51812dc3A010C7d01b50e0d17dc79C8', '0x40FBBE484b8Ee6139Af08446950B088e10b2306A');
    RAISE EXCEPTION 'client upgrade permitted' USING ERRCODE = 'XX000';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
    PERFORM public.upgrade_house_to_hd('0x98e503f35D0a019cB0a251aD243a4cCFCF371F46');
    RAISE EXCEPTION 'client house upgrade permitted' USING ERRCODE = 'XX000';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SELECT 'HD custody SQL assertions passed' AS result;

SET ROLE service_role;
SELECT public.upgrade_wallet_to_hd('11111111-1111-4111-8111-111111111111', '0x70997970C51812dc3A010C7d01b50e0d17dc79C8', '0x40FBBE484b8Ee6139Af08446950B088e10b2306A');
SELECT public.upgrade_house_to_hd('0x98e503f35D0a019cB0a251aD243a4cCFCF371F46');
RESET ROLE;
DO $$ BEGIN
  ASSERT NOT has_function_privilege('anon', 'public.upgrade_wallet_to_hd(uuid,text,text)', 'EXECUTE'), 'anon cannot upgrade wallets';
  ASSERT NOT has_function_privilege('anon', 'public.upgrade_house_to_hd(text)', 'EXECUTE'), 'anon cannot upgrade house';
END $$;
