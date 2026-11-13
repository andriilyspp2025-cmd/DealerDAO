-- Public addresses and audit paths only; no private keys or mnemonics in SQL.
BEGIN;
ALTER TABLE public.wallets
  ADD COLUMN IF NOT EXISTS is_hd_derived BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS hd_derivation_path TEXT,
  ADD COLUMN IF NOT EXISTS loss_derivation_path TEXT;
CREATE OR REPLACE FUNCTION public.sync_wallet_hd_paths() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.is_hd_derived AND
     NEW.derivation_index IS DISTINCT FROM OLD.derivation_index THEN
    RAISE EXCEPTION 'Cannot change the derivation index of an HD wallet';
  END IF;
  NEW.hd_derivation_path := 'm/44''/60''/0''/0/' || NEW.derivation_index::TEXT;
  NEW.loss_derivation_path := 'm/44''/60''/1''/0/' || NEW.derivation_index::TEXT;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS sync_wallet_hd_paths ON public.wallets;
CREATE TRIGGER sync_wallet_hd_paths BEFORE INSERT OR UPDATE ON public.wallets
FOR EACH ROW EXECUTE FUNCTION public.sync_wallet_hd_paths();
UPDATE public.wallets SET
  hd_derivation_path = 'm/44''/60''/0''/0/' || derivation_index::TEXT,
  loss_derivation_path = 'm/44''/60''/1''/0/' || derivation_index::TEXT
WHERE hd_derivation_path IS NULL OR loss_derivation_path IS NULL;
ALTER TABLE public.wallets ALTER COLUMN hd_derivation_path SET NOT NULL,
  ALTER COLUMN loss_derivation_path SET NOT NULL;

CREATE OR REPLACE FUNCTION public.upgrade_wallet_to_hd(
  p_user_id UUID, p_wallet_address TEXT, p_loss_wallet_address TEXT
) RETURNS public.wallets
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE v_wallet public.wallets%ROWTYPE;
BEGIN
  IF p_wallet_address IS NULL OR p_loss_wallet_address IS NULL OR
     p_wallet_address !~ '^0x[0-9a-fA-F]{40}$' OR p_loss_wallet_address !~ '^0x[0-9a-fA-F]{40}$' OR
     lower(p_wallet_address) = lower(p_loss_wallet_address) THEN
    RAISE EXCEPTION 'Invalid or duplicate vault addresses';
  END IF;
  SELECT * INTO STRICT v_wallet FROM public.wallets WHERE user_id = p_user_id FOR UPDATE;
  IF v_wallet.is_hd_derived THEN
    IF lower(v_wallet.wallet_address) <> lower(p_wallet_address) OR
       lower(v_wallet.loss_wallet_address) <> lower(p_loss_wallet_address) THEN
      RAISE EXCEPTION 'HD addresses are immutable; check master mnemonic configuration';
    END IF;
    RETURN v_wallet;
  END IF;
  UPDATE public.wallets SET wallet_address = p_wallet_address, loss_wallet_address = p_loss_wallet_address,
    hd_derivation_path = 'm/44''/60''/0''/0/' || derivation_index::TEXT,
    loss_derivation_path = 'm/44''/60''/1''/0/' || derivation_index::TEXT,
    is_hd_derived = true WHERE id = v_wallet.id RETURNING * INTO v_wallet;
  RETURN v_wallet;
END $$;
REVOKE ALL ON FUNCTION public.upgrade_wallet_to_hd(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.upgrade_wallet_to_hd(UUID, TEXT, TEXT) TO service_role;

ALTER TABLE public.house_treasury
  ADD COLUMN IF NOT EXISTS is_hd_derived BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS hd_derivation_path TEXT NOT NULL DEFAULT 'm/44''/60''/2''/0/0';
CREATE OR REPLACE FUNCTION public.upgrade_house_to_hd(p_wallet_address TEXT) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE v_house public.house_treasury%ROWTYPE;
BEGIN
  IF p_wallet_address IS NULL OR p_wallet_address !~ '^0x[0-9a-fA-F]{40}$' THEN RAISE EXCEPTION 'Invalid house address'; END IF;
  SELECT * INTO STRICT v_house FROM public.house_treasury WHERE id = 1 FOR UPDATE;
  IF v_house.is_hd_derived AND lower(v_house.wallet_address) <> lower(p_wallet_address) THEN
    RAISE EXCEPTION 'HD house address is immutable; check master mnemonic configuration';
  END IF;
  UPDATE public.house_treasury SET wallet_address = p_wallet_address,
    hd_derivation_path = 'm/44''/60''/2''/0/0', is_hd_derived = true WHERE id = 1;
END $$;
REVOKE ALL ON FUNCTION public.upgrade_house_to_hd(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.upgrade_house_to_hd(TEXT) TO service_role;
COMMIT;
