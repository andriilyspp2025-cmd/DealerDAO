-- Minimal Supabase auth surface for a disposable local PostgreSQL instance.
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN;
CREATE SCHEMA auth;
CREATE TABLE auth.users(id UUID PRIMARY KEY DEFAULT gen_random_uuid(), raw_user_meta_data JSONB DEFAULT '{}'::JSONB);
CREATE TABLE public.profiles(id UUID PRIMARY KEY REFERENCES auth.users(id), nickname TEXT NOT NULL,
  country TEXT, us_state TEXT, balance_usdt NUMERIC DEFAULT 0, tier TEXT, kyc TEXT);
CREATE UNIQUE INDEX profiles_nickname_unique_idx ON public.profiles(lower(nickname));
CREATE TABLE public.dealers(id UUID PRIMARY KEY REFERENCES public.profiles(id),status TEXT);
CREATE TABLE public.rooms(id TEXT PRIMARY KEY,dealer_id UUID REFERENCES public.dealers(id),title TEXT,game_type TEXT,dealer_name TEXT,is_live BOOLEAN DEFAULT false);
CREATE TABLE public.kyc_status(user_id UUID PRIMARY KEY REFERENCES public.profiles(id),level INT DEFAULT 0,provider TEXT,status TEXT DEFAULT 'none');
CREATE TABLE auth.mfa_factors(user_id UUID,status TEXT);
CREATE TABLE public.legal_acceptance_log(id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id), document TEXT, version TEXT, accepted_at TIMESTAMPTZ);
CREATE FUNCTION auth.uid() RETURNS UUID LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::UUID
$$;
CREATE FUNCTION auth.role() RETURNS TEXT LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('request.jwt.claim.role', true), '')
$$;
CREATE FUNCTION auth.jwt() RETURNS JSONB LANGUAGE sql STABLE AS $$
  SELECT jsonb_build_object('role', auth.role())
$$;
GRANT USAGE ON SCHEMA auth, public TO anon, authenticated, service_role;
CREATE EXTENSION pgcrypto;
