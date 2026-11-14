import { getSupabase, isSupabaseConfigured } from '../supabase';
import { get } from 'svelte/store';
import { authStore, session, type PlayerSession } from '../../stores/authStore';
import { ensureUserWallet, getUserTransactions } from './wallet';
import type { User } from '@supabase/supabase-js';

let authListenerInitialized = false;
let authRevision = 0;
let historyRevision = 0;
let realtimeUserId: string | null = null;
let realtimeChannel: ReturnType<ReturnType<typeof getSupabase>['channel']> | null = null;
const walletLoads = new Map<string, Promise<void>>();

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
  let verifiedKyc = false;
  try {
    const {data} = await getSupabase().from('kyc_status').select('level,provider,status').eq('user_id',user.id).maybeSingle();
    verifiedKyc = data?.provider === 'sumsub' && data.status === 'approved' && Number(data.level) >= 2;
  } catch { /* Missing verification never elevates an account. */ }
  const is2fa = user.factors?.some(factor => factor.status === 'verified') ?? false;
  const tier = verifiedKyc ? 'tier_2' : is2fa ? 'tier_1' : 'tier_0';
  const kyc = verifiedKyc ? 'verified_tier_2' : 'none';
  const dailyLimit = tier === 'tier_2' ? 50000 : tier === 'tier_1' ? 2000 : 100;
  return {
    id: user.id,
    nickname: [profile.nickname, user.user_metadata?.nickname, user.user_metadata?.display_name, user.email?.split('@')[0]]
      .find((name): name is string => typeof name === 'string' && name.trim().length > 0)?.trim() || 'Player',
    country: (profile.country as string) || '',
    usState: (profile.us_state as string) || undefined,
    email: user.email ?? null,
    wallet: (profile.wallet_address as string) || '',
    tier: (tier as PlayerSession['tier']) || 'tier_0',
    tierLabel: tierLabelFor(tier),
    dailyLimit,
    dailyUsed: 0,
    is2fa,
    kyc: (kyc as PlayerSession['kyc']) || 'none',
    feeWaiverEligible: Boolean(user.email)
  };
}

// Shared by auth restoration, the deposit modal, and Realtime. Ignore late
// responses after logout/account changes, and coalesce requests for this session.
export async function refreshWalletData(userId = get(session)?.id, fresh = false): Promise<void> {
  if (!userId || !isSupabaseConfigured() || get(session)?.id !== userId) return;
  const revision = authRevision;
  const key = `${revision}:${userId}`;
  const existing = walletLoads.get(key);
  if (existing) {
    await existing;
    if (fresh) return refreshWalletData(userId);
    return;
  }
  const current = () => revision === authRevision && get(session)?.id === userId;
  const historyRequest = ++historyRevision;
  // History has independent retries; it must never block the next balance refresh.
  void getUserTransactions(userId).then(value => {
    if (current() && historyRequest === historyRevision) authStore.setTransactions(value);
  }).catch(() => {});
  const request = ensureUserWallet(userId).then(value => {
    if (current()) authStore.setWalletData(value);
  });
  walletLoads.set(key, request);
  try { await request; } finally { walletLoads.delete(key); }
}

function stopRealtime() {
  if (realtimeChannel) void getSupabase().removeChannel(realtimeChannel);
  realtimeChannel = null;
  realtimeUserId = null;
}

function watchWallet(userId: string) {
  if (realtimeUserId === userId) return;
  stopRealtime();
  realtimeUserId = userId;
  const refresh = () => { void refreshWalletData(userId, true).catch(console.error); };
  realtimeChannel = getSupabase().channel(`wallet:${userId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'wallets', filter: `user_id=eq.${userId}` }, refresh)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions', filter: `user_id=eq.${userId}` }, refresh)
    .subscribe();
}

async function hydrateUser(user: User, revision: number): Promise<void> {
  if (revision !== authRevision) return;
  const player = await buildSession(user);
  if (revision !== authRevision) return;
  authStore.setSession(player);
  watchWallet(user.id);
  await refreshWalletData(user.id).catch(console.error);
}

async function signInInternal(user: User): Promise<void> {
  await hydrateUser(user, ++authRevision);
}

export async function signUp(input: SignUpInput): Promise<AuthResult> {
  try {
    const { data, error } = await getSupabase().auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        emailRedirectTo: typeof window !== 'undefined' ? window.location.origin + '/' : undefined,
        data: {
          nickname: input.nickname.trim(),
          display_name: input.nickname.trim(),
          full_name: input.nickname.trim(),
          country: input.country,
          us_state: input.usState ?? null,
          accepted_terms: input.acceptedTerms ? 'true' : 'false'
        }
      }
    });
    if (error) return { ok: false, error: error.message, code: error.code };
    const needsConfirmation = !data.session;
    if (data.session && data.user) await signInInternal(data.user);
    return { ok: true, needsEmailConfirmation: needsConfirmation };
  } catch (error) {
    console.error('[auth] signUp failed:', error);
    return { ok: false, error: 'Authentication is temporarily unavailable.' };
  }
}

export async function signIn(identifier: string, password: string): Promise<AuthResult> {
  try {
    let email = identifier.trim();
    if (!email.includes('@')) {
      const result = await fetch('/.netlify/functions/sign-in-with-nickname', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({nickname:email,password}), signal:AbortSignal.timeout(15000),
      });
      if (!result.ok) return {ok:false, code:'invalid_credentials', error:result.status===401?'INVALID':'Authentication is temporarily unavailable.'};
      const payload = await result.json();
      const {data,error} = await getSupabase().auth.setSession({access_token:payload.session.access_token,refresh_token:payload.session.refresh_token});
      if (error || !data.user) return {ok:false,code:'invalid_credentials',error:'INVALID'};
      await signInInternal(data.user);
      return {ok:true};
    }
    const { data, error } = await getSupabase().auth.signInWithPassword({ email, password });
    if (error) return { ok: false, error: error.message, code: error.code };
    if (data.user) await signInInternal(data.user);
    return { ok: true };
  } catch (error) {
    console.error('[auth] signIn failed:', error);
    return { ok: false, error: 'Authentication is temporarily unavailable.' };
  }
}

export async function sendMagicLink(email: string): Promise<AuthResult> {
  try {
    const { error } = await getSupabase().auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: typeof window !== 'undefined' ? window.location.origin + '/' : undefined }
    });
    if (error) return { ok: false, error: error.message, code: error.code };
    return { ok: true };
  } catch (error) {
    console.error('[auth] sendMagicLink failed:', error);
    return { ok: false, error: 'Authentication is temporarily unavailable.' };
  }
}

export async function resendConfirmationEmail(email: string): Promise<AuthResult> {
  try {
    const { error } = await getSupabase().auth.resend({ type: 'signup', email: email.trim() });
    if (error) return { ok: false, error: error.message, code: error.code };
    return { ok: true };
  } catch (error) {
    console.error('[auth] resendConfirmationEmail failed:', error);
    return { ok: false, error: 'Authentication is temporarily unavailable.' };
  }
}

export async function signInWithOAuth(provider: 'google' | 'apple'): Promise<AuthResult> {
  try {
    const { error } = await getSupabase().auth.signInWithOAuth({
      provider,
      options: { redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined }
    });
    if (error) return { ok: false, error: error.message, code: error.code };
    return { ok: true };
  } catch (error) {
    console.error('[auth] signInWithOAuth failed:', error);
    return { ok: false, error: 'Authentication is temporarily unavailable.' };
  }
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
  ++authRevision;
  stopRealtime();
  authStore.logout();
  await getSupabase().auth.signOut();
}

export function initSupabaseAuthListener(): void {
  if (typeof window === 'undefined' || !isSupabaseConfigured() || authListenerInitialized) return;
  authListenerInitialized = true;
  // INITIAL_SESSION restores the persisted Supabase session. Never return a
  // promise or run profile/wallet requests inside this auth-lock callback.
  getSupabase().auth.onAuthStateChange((_event, supaSession) => {
    const revision = ++authRevision;
    if (!supaSession?.user) {
      stopRealtime();
      authStore.logout();
      return;
    }
    const user = supaSession.user;
    if (get(session)?.id !== user.id) {
      stopRealtime();
      authStore.logout();
    }
    setTimeout(() => { void hydrateUser(user, revision).catch(console.error); }, 0);
  });
}
