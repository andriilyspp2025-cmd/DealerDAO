import { getSupabase, isSupabaseConfigured } from '../supabase';
import { authStore, type PlayerSession } from '../../stores/authStore';
import type { User } from '@supabase/supabase-js';

/**
<<<<<<< HEAD
 * Auth data layer — real Supabase Auth, no mock paths.
 *
 * New users: balance = 0, kyc_status = 'none'. No starting balance,
 * bonuses or auto-KYC. The profile is created by a DB trigger (0002).
 */

export interface SignUpInput {
  nickname: string;
  email: string;
  password: string;
  country: string;
  usState?: string;
  acceptedTerms: boolean;
}

export interface AuthResult {
  ok: boolean;
  needsEmailConfirmation?: boolean;
  error?: string;
  code?: string;
}

function tierLabelFor(tier: string): string {
  if (tier === 'tier_2') return 'Tier 2: Full Verified (VIP)';
  if (tier === 'tier_1') return 'Tier 1: 2FA & Whitelist';
  return 'Tier 0: Unverified';
}

async function buildSession(user: User): Promise<PlayerSession> {
  let profile: Record<string, unknown> = {};
  try {
    const { data } = await getSupabase().from('profiles').select('*').eq('id', user.id).single();
    if (data) profile = data as Record<string, unknown>;
  } catch {
    // ignore — fallback below
  }

  const tier = (profile.tier as string) || 'tier_0';
  const kyc = (profile.kyc as string) || 'none';
  const dailyLimit = tier === 'tier_2' ? 50000 : tier === 'tier_1' ? 2000 : 100;

  return {
    id: user.id,
    nickname: (profile.nickname as string) || (user.email?.split('@')[0]) || 'Player',
    country: (profile.country as string) || '',
    usState: (profile.us_state as string) || undefined,
    email: user.email ?? null,
    wallet: '',
    tier: (tier as PlayerSession['tier']) || 'tier_0',
    tierLabel: tierLabelFor(tier),
    dailyLimit,
    dailyUsed: 0,
    is2fa: false,
    kyc: (kyc as PlayerSession['kyc']) || 'none',
=======
 * Auth data layer: Supabase Auth (email+password, magic link) with a mock
 * fallback. When env vars are absent, a local session is used.
 */

export function supabaseAuthEnabled(): boolean {
  return isSupabaseConfigured();
}

function mapUserToSession(user: User): PlayerSession {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const nickname = (typeof meta.nickname === 'string' && meta.nickname) || (user.email?.split('@')[0]) || 'Player';
  const country = typeof meta.country === 'string' ? meta.country : '';
  const usState = typeof meta.us_state === 'string' ? meta.us_state : undefined;
  return {
    id: user.id,
    nickname,
    country: country === 'US' && usState ? `US-${usState}` : country,
    usState,
    email: user.email ?? null,
    wallet: (typeof meta.wallet === 'string' && meta.wallet) || '',
    tier: 'tier_0',
    tierLabel: 'Tier 0: Unverified',
    dailyLimit: 100,
    dailyUsed: 0,
    is2fa: false,
    kyc: 'none',
>>>>>>> 0a1cb66f02ec3254afd145b4e33433ad285788e1
    feeWaiverEligible: Boolean(user.email)
  };
}

<<<<<<< HEAD
/** Sign up: email+password, metadata (nickname, country, state, terms) in options.data. */
export async function signUp(input: SignUpInput): Promise<AuthResult> {
  const { data, error } = await getSupabase().auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      data: {
        nickname: input.nickname.trim(),
        country: input.country,
        us_state: input.usState ?? null,
        accepted_terms: input.acceptedTerms ? 'true' : 'false'
      }
    }
  });

  if (error) return { ok: false, error: error.message, code: error.code };

  // If email confirmation is disabled, the session exists immediately.
  const needsConfirmation = !data.session;
  if (data.session && data.user) {
    authStore.setSession(await buildSession(data.user));
  }
  return { ok: true, needsEmailConfirmation: needsConfirmation };
}

/** Sign in: email OR nickname + password. Nickname is resolved via a server RPC. */
export async function signIn(identifier: string, password: string): Promise<AuthResult> {
  let email = identifier.trim();

  if (!email.includes('@')) {
    const { data, error } = await getSupabase().rpc('resolve_nickname', { p_nickname: email });
    if (error || !data) {
      return { ok: false, code: 'invalid_credentials', error: 'INVALID' };
    }
    email = data as string;
  }

  const { data, error } = await getSupabase().auth.signInWithPassword({ email, password });
  if (error) return { ok: false, error: error.message, code: error.code };
  if (data.user) authStore.setSession(await buildSession(data.user));
  return { ok: true };
}

/** Magic link — sent only on an explicit button press. */
export async function sendMagicLink(email: string): Promise<AuthResult> {
  const { error } = await getSupabase().auth.signInWithOtp({ email: email.trim() });
  if (error) return { ok: false, error: error.message, code: error.code };
  return { ok: true };
}

/** Resend the confirmation email. */
export async function resendConfirmationEmail(email: string): Promise<AuthResult> {
  const { error } = await getSupabase().auth.resend({ type: 'signup', email: email.trim() });
  if (error) return { ok: false, error: error.message, code: error.code };
  return { ok: true };
}

/** OAuth (Google/Apple) — only when enabled in config/auth.ts. */
export async function signInWithOAuth(provider: 'google' | 'apple'): Promise<AuthResult> {
  const { error } = await getSupabase().auth.signInWithOAuth({
    provider,
    options: { redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined }
  });
  if (error) return { ok: false, error: error.message, code: error.code };
  return { ok: true };
}

/** Nickname availability check (RPC). */
export async function checkNicknameAvailable(nickname: string): Promise<boolean> {
  try {
    const { data, error } = await getSupabase().rpc('nickname_available', { p_nickname: nickname });
    if (error) return false;
    return data === true;
  } catch {
    return false;
  }
}

export async function signOut(): Promise<void> {
  try {
    await getSupabase().auth.signOut();
  } catch {
    // ignore
=======
export async function signInWithEmail(email: string, password: string): Promise<{ ok: boolean; message?: string }> {
  if (!isSupabaseConfigured()) {
    // Mock fallback (local demo session).
    authStore.loginFast(email.split('@')[0], '', email);
    return { ok: true };
  }
  const { data, error } = await getSupabase().auth.signInWithPassword({ email, password });
  if (error) return { ok: false, message: error.message };
  if (data.user) authStore.setSession(mapUserToSession(data.user));
  return { ok: true };
}

export async function sendMagicLink(email: string): Promise<{ ok: boolean; message?: string }> {
  if (!isSupabaseConfigured()) {
    authStore.loginFast(email.split('@')[0], '', email);
    return { ok: true };
  }
  const { error } = await getSupabase().auth.signInWithOtp({ email });
  if (error) return { ok: false, message: error.message };
  return { ok: true };
}

export async function signOut(): Promise<void> {
  if (isSupabaseConfigured()) {
    await getSupabase().auth.signOut();
>>>>>>> 0a1cb66f02ec3254afd145b4e33433ad285788e1
  }
  authStore.logout();
}

<<<<<<< HEAD
/** Syncs Supabase Auth → authStore (header player badge). */
export function initSupabaseAuthListener(): void {
  if (typeof window === 'undefined' || !isSupabaseConfigured()) return;
  const supabase = getSupabase();

  supabase.auth.onAuthStateChange((_event, session) => {
    if (session?.user) {
      buildSession(session.user).then((s) => authStore.setSession(s));
=======
/**
 * Syncs Supabase Auth → authStore (populates the header player badge).
 * Called once on client start.
 */
export function initSupabaseAuthListener(): void {
  if (typeof window === 'undefined' || !isSupabaseConfigured()) return;
  const supabase = getSupabase();
  supabase.auth.onAuthStateChange((_event, session) => {
    if (session?.user) {
      authStore.setSession(mapUserToSession(session.user));
>>>>>>> 0a1cb66f02ec3254afd145b4e33433ad285788e1
    } else {
      authStore.logout();
    }
  });
<<<<<<< HEAD

  supabase.auth.getSession().then(({ data }) => {
    if (data.session?.user) {
      buildSession(data.session.user).then((s) => authStore.setSession(s));
    }
=======
  // Restore the existing session on load.
  supabase.auth.getSession().then(({ data }) => {
    if (data.session?.user) authStore.setSession(mapUserToSession(data.session.user));
>>>>>>> 0a1cb66f02ec3254afd145b4e33433ad285788e1
  });
}
