import { getSupabase, isSupabaseConfigured } from '../supabase';
import { authStore, type PlayerSession } from '../../stores/authStore';
import { ensureUserWallet, getUserWallet, getUserTransactions } from './wallet';
import type { User } from '@supabase/supabase-js';

let authListenerInitialized = false;
let isLoadingWallet = false;

interface SignUpInput {
  nickname: string;
  email: string;
  password: string;
  country: string;
  usState?: string;
  acceptedTerms: boolean;
}

interface AuthResult {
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
    const { data } = await getSupabase().from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (data) profile = data as Record<string, unknown>;
  } catch {}
  const tier = (profile.tier as string) || 'tier_0';
  const kyc = (profile.kyc as string) || 'none';
  const dailyLimit = tier === 'tier_2' ? 50000 : tier === 'tier_1' ? 2000 : 100;
  return {
    id: user.id,
    nickname: (profile.nickname as string) || (user.email?.split('@')[0]) || 'Player',
    country: (profile.country as string) || '',
    usState: (profile.us_state as string) || undefined,
    email: user.email ?? null,
    wallet: (profile.wallet_address as string) || '',
    tier: (tier as PlayerSession['tier']) || 'tier_0',
    tierLabel: tierLabelFor(tier),
    dailyLimit,
    dailyUsed: 0,
    is2fa: false,
    kyc: (kyc as PlayerSession['kyc']) || 'none',
    feeWaiverEligible: Boolean(user.email)
  };
}

async function loadWalletData(userId: string): Promise<void> {
  if (!userId || isLoadingWallet) return;
  isLoadingWallet = true;
  try {
    if (!isSupabaseConfigured()) {
      authStore.setWalletData(null);
      authStore.setTransactions([]);
      return;
    }
    const w = await ensureUserWallet(userId);
    const txs = await getUserTransactions(userId);
    authStore.setWalletData(w);
    authStore.setTransactions(txs);
  } catch (err) {
    console.error('[auth] loadWalletData failed:', err);
    authStore.setWalletData(null);
    authStore.setTransactions([]);
  } finally {
    isLoadingWallet = false;
  }
}

async function signUpInternal(user: User): Promise<void> {
  authStore.setSession(await buildSession(user));
  setTimeout(() => { loadWalletData(user.id); }, 0);
}

async function signInInternal(user: User): Promise<void> {
  authStore.setSession(await buildSession(user));
  setTimeout(() => { loadWalletData(user.id); }, 0);
}

export async function signUp(input: SignUpInput): Promise<AuthResult> {
  const { data, error } = await getSupabase().auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      emailRedirectTo: typeof window !== 'undefined' ? window.location.origin + '/' : undefined,
      data: {
        nickname: input.nickname.trim(),
        country: input.country,
        us_state: input.usState ?? null,
        accepted_terms: input.acceptedTerms ? 'true' : 'false'
      }
    }
  });
  if (error) return { ok: false, error: error.message, code: error.code };
  const needsConfirmation = !data.session;
  if (data.session && data.user) await signUpInternal(data.user);
  return { ok: true, needsEmailConfirmation: needsConfirmation };
}

export async function signIn(identifier: string, password: string): Promise<AuthResult> {
  let email = identifier.trim();
  if (!email.includes('@')) {
    try {
      const { data, error: rpcError } = await getSupabase().rpc('resolve_nickname', { p_nickname: email });
      if (rpcError || !data) return { ok: false, code: 'invalid_credentials', error: 'INVALID' };
      email = data as string;
    } catch { return { ok: false, code: 'invalid_credentials', error: 'INVALID' }; }
  }
  const { data, error } = await getSupabase().auth.signInWithPassword({ email, password });
  if (error) return { ok: false, error: error.message, code: error.code };
  if (data.user) await signInInternal(data.user);
  return { ok: true };
}

export async function sendMagicLink(email: string): Promise<AuthResult> {
  const { error } = await getSupabase().auth.signInWithOtp({
    email: email.trim(),
    options: { emailRedirectTo: typeof window !== 'undefined' ? window.location.origin + '/' : undefined }
  });
  if (error) return { ok: false, error: error.message, code: error.code };
  return { ok: true };
}

export async function resendConfirmationEmail(email: string): Promise<AuthResult> {
  const { error } = await getSupabase().auth.resend({ type: 'signup', email: email.trim() });
  if (error) return { ok: false, error: error.message, code: error.code };
  return { ok: true };
}

export async function signInWithOAuth(provider: 'google' | 'apple'): Promise<AuthResult> {
  const { error } = await getSupabase().auth.signInWithOAuth({
    provider,
    options: { redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined }
  });
  if (error) return { ok: false, error: error.message, code: error.code };
  return { ok: true };
}

export type NicknameAvailability = 'available' | 'taken' | 'unknown';
export async function checkNicknameAvailable(nickname: string): Promise<NicknameAvailability> {
  if (!isSupabaseConfigured()) return 'unknown';
  try {
    const { data, error } = await getSupabase().rpc('nickname_available', { p_nickname: nickname });
    if (error) return 'unknown';
    return data === true ? 'available' : 'taken';
  } catch { return 'unknown'; }
}

export async function signOut(): Promise<void> {
  try { await getSupabase().auth.signOut(); } catch {}
  authStore.logout();
}

export function initSupabaseAuthListener(): void {
  if (typeof window === 'undefined' || !isSupabaseConfigured() || authListenerInitialized) return;
  authListenerInitialized = true;
  const supabase = getSupabase();
  supabase.auth.onAuthStateChange((event, supaSession) => {
    setTimeout(() => {
      if (supaSession?.user) {
        signInInternal(supaSession.user);
      } else {
        authStore.logout();
      }
    }, 0);
  });
  supabase.auth.getSession().then(async ({ data }) => {
    if (data.session?.user) {
      await signInInternal(data.session.user);
      await loadWalletData(data.session.user.id);
    }
  });
}
