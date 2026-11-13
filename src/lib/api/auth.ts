import { getSupabase, isSupabaseConfigured } from '../supabase';
import { authStore, type PlayerSession } from '../../stores/authStore';
import type { User } from '@supabase/supabase-js';

/**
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
    feeWaiverEligible: Boolean(user.email)
  };
}

/** Sign up: email+password, metadata (nickname, country, state, terms) in options.data. */
export async function signUp(input: SignUpInput): Promise<AuthResult> {
  const { data, error } = await getSupabase().auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      emailRedirectTo: typeof window !== "undefined" ? window.location.origin + "/" : undefined,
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
    options: {
      emailRedirectTo: typeof window !== "undefined" ? window.location.origin + "/" : undefined, redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined }
  });
  if (error) return { ok: false, error: error.message, code: error.code };
  return { ok: true };
}

/** Nickname availability check (RPC). Three outcomes — never "taken" on error. */
export type NicknameAvailability = 'available' | 'taken' | 'unknown';

export async function checkNicknameAvailable(nickname: string): Promise<NicknameAvailability> {
  // Mock mode (no env) — we can't check, so return neutral, not "taken".
  if (!isSupabaseConfigured()) {
    return 'unknown';
  }
  try {
    const { data, error } = await getSupabase().rpc('nickname_available', { p_nickname: nickname });
    if (error) {
      console.warn('[nickname] availability check error:', error);
      return 'unknown';
    }
    return data === true ? 'available' : 'taken';
  } catch (err) {
    console.warn('[nickname] availability check failed:', err);
    return 'unknown';
  }
}

export async function signOut(): Promise<void> {
  try {
    await getSupabase().auth.signOut();
  } catch {
    // ignore
  }
  authStore.logout();
}

/** Syncs Supabase Auth → authStore (header player badge). */
export function initSupabaseAuthListener(): void {
  if (typeof window === 'undefined' || !isSupabaseConfigured()) return;
  const supabase = getSupabase();

  supabase.auth.onAuthStateChange((_event, session) => {
    if (session?.user) {
      buildSession(session.user).then((s) => authStore.setSession(s));
    } else {
      authStore.logout();
    }
  });

  supabase.auth.getSession().then(({ data }) => {
    if (data.session?.user) {
      buildSession(data.session.user).then((s) => authStore.setSession(s));
    }
  });
}
