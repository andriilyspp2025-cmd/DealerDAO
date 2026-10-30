import { getSupabase, isSupabaseConfigured } from '../supabase';
import { authStore, type PlayerSession } from '../../stores/authStore';
import type { User } from '@supabase/supabase-js';

/**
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
    feeWaiverEligible: Boolean(user.email)
  };
}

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
  }
  authStore.logout();
}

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
    } else {
      authStore.logout();
    }
  });
  // Restore the existing session on load.
  supabase.auth.getSession().then(({ data }) => {
    if (data.session?.user) authStore.setSession(mapUserToSession(data.session.user));
  });
}
