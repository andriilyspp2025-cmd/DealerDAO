-- 0003 replaced the profile trigger function with a wallet-only implementation.
-- Consolidate both known signup triggers into one atomic profile+wallet hook.
BEGIN;
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE
  v_nickname TEXT := coalesce(nullif(btrim(NEW.raw_user_meta_data->>'nickname'), ''),
    nullif(btrim(NEW.raw_user_meta_data->>'display_name'), ''), 'player_' || left(NEW.id::TEXT, 8));
BEGIN
  v_nickname := regexp_replace(v_nickname, '[^A-Za-z0-9_]', '', 'g');
  IF length(v_nickname) < 3 THEN v_nickname := 'player_' || left(NEW.id::TEXT, 8); END IF;
  INSERT INTO public.profiles(id, nickname, country, us_state, balance_usdt, tier, kyc)
  VALUES (NEW.id, v_nickname, coalesce(NEW.raw_user_meta_data->>'country', ''),
    nullif(NEW.raw_user_meta_data->>'us_state', ''), 0, 'tier_0', 'none')
  ON CONFLICT (id) DO NOTHING;
  IF coalesce(NEW.raw_user_meta_data->>'accepted_terms', 'false') = 'true' THEN
    INSERT INTO public.legal_acceptance_log(user_id, document, version, accepted_at)
    VALUES (NEW.id, 'terms', '2026-10-29', now()),
      (NEW.id, 'privacy', '2026-10-29', now()),
      (NEW.id, 'responsible', '2026-10-29', now());
  END IF;
  PERFORM public.ensure_user_wallet(NEW.id);
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_created_wallet ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
COMMIT;
